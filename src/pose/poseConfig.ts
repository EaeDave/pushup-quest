import type { RepCounterConfig } from "./repCounter";

/**
 * MediaPipe asset locations. Centralized so swapping the CDN for locally
 * vendored files (required for offline Tauri builds) is a one-line change.
 * WASM is pinned to the installed @mediapipe/tasks-vision version.
 */
export const POSE_WASM_PATH = "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.35/wasm";
export const POSE_MODEL_URL =
  "https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_lite/float16/latest/pose_landmarker_lite.task";

/**
 * Rep thresholds tuned for front-facing pushups: elbows near-straight at the
 * top, bent past ~100 deg at the bottom. The interval debounces camera jitter.
 */
export const REP_COUNTER_CONFIG: RepCounterConfig = {
  downAngle: 100,
  upAngle: 150,
  minRepIntervalMs: 400,
};

/** Cap detection near 30fps; MediaPipe can't sustain 60fps on mid-range phones. */
export const DETECT_INTERVAL_MS = 1000 / 30;
