import { beforeEach, describe, expect, it } from "vitest";
import {
  createPushupDetector,
  measurePushupFrame,
  type PushupConfig,
  type PushupDetector,
} from "./pushupDetector";
import { POSE_LANDMARK } from "./landmarkIndices";
import type { Landmark, PoseFrame } from "./poseTypes";
import { PUSHUP_CONFIG } from "./poseConfig";

// smoothing: 1 makes the EMA equal the raw reading, so the state-machine tests
// are deterministic and isolated from the smoothing filter.
const CONFIG: PushupConfig = {
  topAngle: 150,
  bottomAngle: 95,
  minVisibility: 0.6,
  smoothing: 1,
  confirmFrames: 3,
  minRepIntervalMs: 600,
  minShoulderTravel: 0.03,
};

const L = POSE_LANDMARK;

function blank(): Landmark[] {
  return Array.from({ length: 33 }, () => ({ x: 0, y: 0, z: 0, visibility: 1 }));
}

// Place a world arm so shoulder-elbow-wrist subtends exactly `angleDeg` at the elbow.
function setArm(world: Landmark[], shoulder: number, elbow: number, wrist: number, angleDeg: number): void {
  const r = (angleDeg * Math.PI) / 180;
  world[shoulder] = { x: 0, y: 1, z: 0, visibility: 1 };
  world[elbow] = { x: 0, y: 0, z: 0, visibility: 1 };
  world[wrist] = { x: Math.sin(r), y: Math.cos(r), z: 0, visibility: 1 };
}

interface FrameOpts {
  leftAngle?: number;
  rightAngle?: number;
  shoulderY?: number;
  leftVisible?: boolean;
  rightVisible?: boolean;
}

function makeFrame(opts: FrameOpts = {}): PoseFrame {
  const { leftAngle = 170, rightAngle = 170, shoulderY = 0.4, leftVisible = true, rightVisible = true } = opts;
  const landmarks = blank();
  const worldLandmarks = blank();
  setArm(worldLandmarks, L.LEFT_SHOULDER, L.LEFT_ELBOW, L.LEFT_WRIST, leftAngle);
  setArm(worldLandmarks, L.RIGHT_SHOULDER, L.RIGHT_ELBOW, L.RIGHT_WRIST, rightAngle);
  const leftVis = leftVisible ? 1 : 0;
  const rightVis = rightVisible ? 1 : 0;
  for (const idx of [L.LEFT_SHOULDER, L.LEFT_ELBOW, L.LEFT_WRIST]) {
    landmarks[idx] = { x: 0, y: shoulderY, z: 0, visibility: leftVis };
  }
  for (const idx of [L.RIGHT_SHOULDER, L.RIGHT_ELBOW, L.RIGHT_WRIST]) {
    landmarks[idx] = { x: 0, y: shoulderY, z: 0, visibility: rightVis };
  }
  return { landmarks, worldLandmarks, timestampMs: 0 };
}

interface Segment {
  angle: number;
  shoulderY: number;
  frames?: number;
  visible?: boolean;
}

/** Feed phase segments at a fixed frame cadence; returns total reps counted. */
function play(detector: PushupDetector, segments: Segment[], step = 100): number {
  let ts = 0;
  for (const seg of segments) {
    const frames = seg.frames ?? 4;
    for (let i = 0; i < frames; i++) {
      detector.update(
        makeFrame({
          leftAngle: seg.angle,
          rightAngle: seg.angle,
          shoulderY: seg.shoulderY,
          leftVisible: seg.visible ?? true,
          rightVisible: seg.visible ?? true,
        }),
        ts,
      );
      ts += step;
    }
  }
  return detector.state.reps;
}

const TOP = { angle: 170, shoulderY: 0.4 };
const BOTTOM = { angle: 90, shoulderY: 0.55 };

describe("measurePushupFrame", () => {
  it("reports the mean elbow angle when both arms are visible", () => {
    const m = measurePushupFrame(makeFrame({ leftAngle: 170, rightAngle: 90 }), CONFIG);
    expect(m.bothArmsVisible).toBe(true);
    expect(m.elbowAngle).toBeCloseTo(130);
  });

  it("is unmeasurable when one arm is below the visibility threshold", () => {
    const m = measurePushupFrame(makeFrame({ leftVisible: false }), CONFIG);
    expect(m.bothArmsVisible).toBe(false);
    expect(m.elbowAngle).toBeNaN();
    expect(m.shoulderY).toBeNaN();
  });
});

describe("pushup detector", () => {
  let detector: PushupDetector;
  beforeEach(() => {
    detector = createPushupDetector(CONFIG);
  });

  it("counts one clean top-bottom-top rep", () => {
    expect(play(detector, [TOP, BOTTOM, TOP])).toBe(1);
  });

  it("counts two well-separated reps", () => {
    expect(play(detector, [TOP, BOTTOM, TOP, BOTTOM, TOP])).toBe(2);
  });

  // Regression: the reported bug where moving a single elbow counted a rep.
  it("does NOT count when only one arm bends", () => {
    let ts = 0;
    const push = (leftAngle: number, rightAngle: number, shoulderY: number) => {
      for (let i = 0; i < 4; i++) {
        detector.update(makeFrame({ leftAngle, rightAngle, shoulderY }), ts);
        ts += 100;
      }
    };
    push(170, 170, 0.4); // top
    push(90, 170, 0.55); // only the left arm flexes
    push(170, 170, 0.4); // top
    expect(detector.state.reps).toBe(0);
  });

  // Regression: bending both arms without the torso moving must not count.
  it("does NOT count when the shoulders never travel", () => {
    const flat = 0.4;
    expect(
      play(detector, [
        { angle: 170, shoulderY: flat },
        { angle: 90, shoulderY: flat },
        { angle: 170, shoulderY: flat },
      ]),
    ).toBe(0);
  });

  // Regression: jittery angles that never hold an extreme must not count.
  it("does NOT count jitter that never holds an extreme", () => {
    let ts = 0;
    for (const angle of [170, 90, 165, 95, 150, 100, 160, 92, 170]) {
      detector.update(makeFrame({ leftAngle: angle, rightAngle: angle, shoulderY: 0.4 + (ts % 200) / 1000 }), ts);
      ts += 100;
    }
    expect(detector.state.reps).toBe(0);
  });

  it("debounces a second rep that arrives too quickly", () => {
    // step 40ms keeps the two reps inside the 600ms debounce window.
    expect(play(detector, [TOP, BOTTOM, TOP, BOTTOM, TOP], 40)).toBe(1);
  });

  it("does NOT count a partial rep that never returns to the top", () => {
    expect(play(detector, [TOP, BOTTOM])).toBe(0);
  });

  it("aborts the in-progress rep when tracking is lost mid-descent", () => {
    expect(
      play(detector, [
        TOP,
        BOTTOM,
        { angle: 90, shoulderY: 0.55, frames: 2, visible: false }, // arms leave frame
        TOP,
      ]),
    ).toBe(0);
  });

  it("counts a clean rep under the shipped PUSHUP_CONFIG", () => {
    const shipped = createPushupDetector(PUSHUP_CONFIG);
    // Extra frames per phase so the smoothed (EMA) angle settles past each threshold.
    expect(
      play(
        shipped,
        [
          { angle: 175, shoulderY: 0.35, frames: 8 },
          { angle: 80, shoulderY: 0.55, frames: 8 },
          { angle: 175, shoulderY: 0.35, frames: 8 },
        ],
        100,
      ),
    ).toBe(1);
  });
});
