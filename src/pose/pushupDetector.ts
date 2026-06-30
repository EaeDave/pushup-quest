import type { Landmark, PoseFrame } from "./poseTypes";
import { POSE_LANDMARK } from "./landmarkIndices";
import { angleAtVertex3D } from "./geometry";

export type PushupPhase = "up" | "down";

export interface PushupConfig {
  /** Elbow angle (deg) at/above which the arms count as extended (top). */
  topAngle: number;
  /** Elbow angle (deg) at/below which the arms count as flexed (bottom). */
  bottomAngle: number;
  /** Minimum per-landmark visibility for an arm joint to be trusted. */
  minVisibility: number;
  /** EMA factor for the elbow angle in (0, 1]; lower = more smoothing. */
  smoothing: number;
  /** Consecutive frames at an extreme required to confirm it (debounces jitter). */
  confirmFrames: number;
  /** Minimum milliseconds between counted reps. */
  minRepIntervalMs: number;
  /**
   * Minimum vertical shoulder travel (fraction of frame height) within a rep.
   * Rejects "elbow-only" motion where the torso never moves. 0 disables the gate.
   */
  minShoulderTravel: number;
}

export interface FrameMeasurement {
  /** Mean elbow angle of both arms (deg), or NaN when not measurable. */
  elbowAngle: number;
  /** Both arms' shoulder/elbow/wrist clear the visibility threshold. */
  bothArmsVisible: boolean;
  /** Mean normalized image-y of the shoulders, or NaN when unavailable. */
  shoulderY: number;
}

function armVisible(landmarks: Landmark[], joints: readonly number[], minVisibility: number): boolean {
  for (const idx of joints) {
    const lm = landmarks[idx];
    if (!lm || (lm.visibility ?? 0) < minVisibility) return false;
  }
  return true;
}

function elbowAngle3D(world: Landmark[], shoulder: number, elbow: number, wrist: number): number {
  const s = world[shoulder];
  const e = world[elbow];
  const w = world[wrist];
  if (!s || !e || !w) return NaN;
  return angleAtVertex3D(s, e, w);
}

/**
 * Reduce a raw pose into the three signals the rep machine needs. The elbow
 * angle is the mean of both arms — a one-arm motion leaves it mid-range and so
 * never reaches the bottom threshold, which is exactly what we want.
 */
export function measurePushupFrame(frame: PoseFrame, config: PushupConfig): FrameMeasurement {
  const L = POSE_LANDMARK;
  const img = frame.landmarks;
  const world = frame.worldLandmarks;

  const leftVisible = armVisible(img, [L.LEFT_SHOULDER, L.LEFT_ELBOW, L.LEFT_WRIST], config.minVisibility);
  const rightVisible = armVisible(img, [L.RIGHT_SHOULDER, L.RIGHT_ELBOW, L.RIGHT_WRIST], config.minVisibility);
  const bothArmsVisible = leftVisible && rightVisible;

  const left = elbowAngle3D(world, L.LEFT_SHOULDER, L.LEFT_ELBOW, L.LEFT_WRIST);
  const right = elbowAngle3D(world, L.RIGHT_SHOULDER, L.RIGHT_ELBOW, L.RIGHT_WRIST);
  const measurable = bothArmsVisible && !Number.isNaN(left) && !Number.isNaN(right);
  const elbowAngle = measurable ? (left + right) / 2 : NaN;

  const leftShoulder = img[L.LEFT_SHOULDER];
  const rightShoulder = img[L.RIGHT_SHOULDER];
  const shoulderY =
    bothArmsVisible && leftShoulder && rightShoulder ? (leftShoulder.y + rightShoulder.y) / 2 : NaN;

  return { elbowAngle, bothArmsVisible, shoulderY };
}

export interface PushupState {
  phase: PushupPhase;
  reps: number;
  lastRepMs: number;
  /** Smoothed elbow angle; NaN until the first reading. */
  ema: number;
  upFrames: number;
  downFrames: number;
  /** A bottom has been confirmed since the last top (range-of-motion started). */
  reachedBottom: boolean;
  /** Shoulder-y span trackers for the current rep (min/max since last top). */
  minShoulderY: number;
  maxShoulderY: number;
}

export interface PushupStep {
  state: PushupState;
  counted: boolean;
}

export function initialPushupState(): PushupState {
  return {
    phase: "up",
    reps: 0,
    lastRepMs: Number.NEGATIVE_INFINITY,
    ema: NaN,
    upFrames: 0,
    downFrames: 0,
    reachedBottom: false,
    minShoulderY: NaN,
    maxShoulderY: NaN,
  };
}

function minSkipNaN(a: number, b: number): number {
  if (Number.isNaN(a)) return b;
  if (Number.isNaN(b)) return a;
  return Math.min(a, b);
}

function maxSkipNaN(a: number, b: number): number {
  if (Number.isNaN(a)) return b;
  if (Number.isNaN(b)) return a;
  return Math.max(a, b);
}

/**
 * Pure per-frame transition for the hardened pushup rep machine. A rep is
 * counted only when, with both arms tracked, the smoothed elbow angle is held
 * at the top, then the bottom, then the top again (full range of motion over
 * `confirmFrames` frames each), the shoulders actually travelled vertically,
 * and the debounce window has elapsed. NaN/out-of-position frames abort the
 * in-progress rep without losing the running count.
 */
export function nextPushupState(
  state: PushupState,
  measurement: FrameMeasurement,
  timestampMs: number,
  config: PushupConfig,
): PushupStep {
  if (!measurement.bothArmsVisible || Number.isNaN(measurement.elbowAngle)) {
    return {
      state: { ...state, upFrames: 0, downFrames: 0, reachedBottom: false },
      counted: false,
    };
  }

  const ema = Number.isNaN(state.ema)
    ? measurement.elbowAngle
    : config.smoothing * measurement.elbowAngle + (1 - config.smoothing) * state.ema;
  const minShoulderY = minSkipNaN(state.minShoulderY, measurement.shoulderY);
  const maxShoulderY = maxSkipNaN(state.maxShoulderY, measurement.shoulderY);
  const base: PushupState = { ...state, ema, minShoulderY, maxShoulderY };

  if (ema <= config.bottomAngle) {
    const downFrames = state.downFrames + 1;
    const confirmed = downFrames >= config.confirmFrames;
    return {
      state: {
        ...base,
        downFrames,
        upFrames: 0,
        phase: confirmed ? "down" : state.phase,
        reachedBottom: state.reachedBottom || confirmed,
      },
      counted: false,
    };
  }

  if (ema >= config.topAngle) {
    const upFrames = state.upFrames + 1;
    if (upFrames < config.confirmFrames) {
      return { state: { ...base, upFrames, downFrames: 0 }, counted: false };
    }
    const travel = maxShoulderY - minShoulderY;
    const travelledEnough =
      config.minShoulderTravel <= 0 || (Number.isFinite(travel) && travel >= config.minShoulderTravel);
    const debounced = timestampMs - state.lastRepMs < config.minRepIntervalMs;
    const counts = state.phase === "down" && state.reachedBottom && travelledEnough && !debounced;
    return {
      state: {
        ...base,
        phase: "up",
        upFrames,
        downFrames: 0,
        reachedBottom: false,
        reps: counts ? state.reps + 1 : state.reps,
        lastRepMs: counts ? timestampMs : state.lastRepMs,
        // Reset the travel baseline at the freshly confirmed top.
        minShoulderY: measurement.shoulderY,
        maxShoulderY: measurement.shoulderY,
      },
      counted: counts,
    };
  }

  // Mid-range frame: extremes must be consecutive, so clear the confirm counters.
  return { state: { ...base, upFrames: 0, downFrames: 0 }, counted: false };
}

export interface PushupDetectorResult {
  counted: boolean;
  phase: PushupPhase;
  /** Smoothed elbow angle (deg), or NaN when not measurable. */
  elbowAngle: number;
  /** Both arms are tracked well enough to count reps. */
  inPosition: boolean;
}

export interface PushupDetector {
  update(frame: PoseFrame, timestampMs: number): PushupDetectorResult;
  readonly state: PushupState;
  reset(): void;
}

/** Stateful wrapper around the pure pipeline for the detection loop. */
export function createPushupDetector(config: PushupConfig): PushupDetector {
  let state = initialPushupState();
  return {
    update(frame, timestampMs) {
      const measurement = measurePushupFrame(frame, config);
      const step = nextPushupState(state, measurement, timestampMs, config);
      state = step.state;
      return {
        counted: step.counted,
        phase: state.phase,
        elbowAngle: state.ema,
        inPosition: measurement.bothArmsVisible,
      };
    },
    get state() {
      return state;
    },
    reset() {
      state = initialPushupState();
    },
  };
}
