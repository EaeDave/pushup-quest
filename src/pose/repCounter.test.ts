import { describe, expect, it } from "vitest";
import {
  createRepCounter,
  initialRepState,
  nextRepState,
  type RepCounterConfig,
} from "./repCounter";

const CONFIG: RepCounterConfig = { downAngle: 100, upAngle: 150, minRepIntervalMs: 400 };

function playback(frames: Array<[angle: number, ts: number]>) {
  let state = initialRepState();
  let counted = 0;
  for (const [angle, ts] of frames) {
    const step = nextRepState(state, angle, ts, CONFIG);
    state = step.state;
    if (step.counted) counted += 1;
  }
  return { state, counted };
}

describe("nextRepState", () => {
  it("starts in the up phase with zero reps", () => {
    const s = initialRepState();
    expect(s.phase).toBe("up");
    expect(s.reps).toBe(0);
  });

  it("does not count while staying extended", () => {
    const step = nextRepState(initialRepState(), 170, 0, CONFIG);
    expect(step.counted).toBe(false);
    expect(step.state.phase).toBe("up");
  });

  it("does not count a partial dip that never reaches downAngle", () => {
    const { state } = playback([
      [160, 0],
      [130, 100],
      [120, 200],
      [160, 300],
    ]);
    expect(state.reps).toBe(0);
  });

  it("counts one full down-then-up cycle", () => {
    const { state, counted } = playback([
      [170, 0],
      [90, 500],
      [95, 700],
      [160, 1000],
    ]);
    expect(state.reps).toBe(1);
    expect(counted).toBe(1);
    expect(state.phase).toBe("up");
  });

  it("counts two separated reps", () => {
    const { state } = playback([
      [90, 0],
      [160, 600],
      [90, 1500],
      [160, 2100],
    ]);
    expect(state.reps).toBe(2);
  });

  it("debounces a second rep that arrives too quickly", () => {
    const { state } = playback([
      [90, 0],
      [160, 500],
      [90, 600],
      [160, 700],
    ]);
    expect(state.reps).toBe(1);
    expect(state.phase).toBe("up");
  });

  it("leaves state untouched on a NaN reading", () => {
    const start = { phase: "down" as const, reps: 3, lastRepMs: 100 };
    const step = nextRepState(start, NaN, 999, CONFIG);
    expect(step.counted).toBe(false);
    expect(step.state).toEqual(start);
  });
});

describe("createRepCounter", () => {
  it("accumulates reps across updates and resets cleanly", () => {
    const counter = createRepCounter(CONFIG);
    counter.update(90, 0);
    counter.update(160, 600);
    expect(counter.state.reps).toBe(1);
    counter.reset();
    expect(counter.state.reps).toBe(0);
    expect(counter.state.phase).toBe("up");
  });
});
