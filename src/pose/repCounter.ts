export type RepPhase = "up" | "down";

export interface RepCounterConfig {
  /** Enter the "down" phase when the elbow angle drops below this (degrees). */
  downAngle: number;
  /** Count a rep when, while "down", the elbow angle rises above this. */
  upAngle: number;
  /** Reject reps closer together than this (ms) to debounce jitter. */
  minRepIntervalMs: number;
}

export interface RepCounterState {
  phase: RepPhase;
  reps: number;
  lastRepMs: number;
}

export interface RepStep {
  state: RepCounterState;
  counted: boolean;
}

export function initialRepState(): RepCounterState {
  // lastRepMs = -Infinity so the first rep is never debounced.
  return { phase: "up", reps: 0, lastRepMs: Number.NEGATIVE_INFINITY };
}

/**
 * Pure transition for the pushup rep state machine. Hysteresis (separate down
 * and up thresholds) plus a debounce window stop a single noisy descent from
 * logging multiple reps. A NaN angle (unreliable pose) leaves state untouched.
 */
export function nextRepState(
  state: RepCounterState,
  angleDeg: number,
  timestampMs: number,
  config: RepCounterConfig,
): RepStep {
  if (Number.isNaN(angleDeg)) return { state, counted: false };

  if (state.phase === "up") {
    if (angleDeg < config.downAngle) {
      return { state: { ...state, phase: "down" }, counted: false };
    }
    return { state, counted: false };
  }

  // phase === "down": rising back through upAngle completes a rep.
  if (angleDeg > config.upAngle) {
    const tooSoon = timestampMs - state.lastRepMs < config.minRepIntervalMs;
    if (tooSoon) {
      return { state: { ...state, phase: "up" }, counted: false };
    }
    return {
      state: { phase: "up", reps: state.reps + 1, lastRepMs: timestampMs },
      counted: true,
    };
  }
  return { state, counted: false };
}

export interface RepCounter {
  update(angleDeg: number, timestampMs: number): RepStep;
  readonly state: RepCounterState;
  reset(): void;
}

/** Stateful wrapper around {@link nextRepState} for the detection loop. */
export function createRepCounter(config: RepCounterConfig): RepCounter {
  let state = initialRepState();
  return {
    update(angleDeg, timestampMs) {
      const step = nextRepState(state, angleDeg, timestampMs, config);
      state = step.state;
      return step;
    },
    get state() {
      return state;
    },
    reset() {
      state = initialRepState();
    },
  };
}
