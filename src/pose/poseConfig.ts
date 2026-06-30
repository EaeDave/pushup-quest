import type { PushupConfig } from "./pushupDetector";

/**
 * MediaPipe asset locations. Centralized so swapping the CDN for locally
 * vendored files (required for offline Tauri builds) is a one-line change.
 * WASM is pinned to the installed @mediapipe/tasks-vision version.
 */
export const POSE_WASM_PATH = "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.35/wasm";
export const POSE_MODEL_URL =
  "https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_lite/float16/latest/pose_landmarker_lite.task";

/**
 * Hardened front-view pushup thresholds. The elbow angle comes from 3D world
 * landmarks; a rep needs the full range of motion confirmed over several frames,
 * both arms visible, and real vertical shoulder travel. Tune here, not in the
 * detector. `minShoulderTravel` is the main dial if the camera placement makes
 * vertical motion small (lower it) or noisy (raise it).
 */
export const PUSHUP_CONFIG: PushupConfig = {
  topAngle: 150,
  bottomAngle: 95,
  minVisibility: 0.6,
  smoothing: 0.5,
  confirmFrames: 3,
  minRepIntervalMs: 600,
  minShoulderTravel: 0.03,
};

/** Cap detection near 30fps; MediaPipe can't sustain 60fps on mid-range phones. */
export const DETECT_INTERVAL_MS = 1000 / 30;
