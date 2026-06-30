/** A single body landmark in normalized image space (x, y in [0, 1]). */
export interface Landmark {
  x: number;
  y: number;
  z: number;
  /** Model confidence the landmark is present and located here, in [0, 1]. */
  visibility?: number;
}

/** One detected pose for a single video frame. */
export interface PoseFrame {
  /** Normalized image-space landmarks (x, y in [0, 1]) with visibility. */
  landmarks: Landmark[];
  /**
   * Metric, hip-centered 3D landmarks (meters). Perspective is removed, so
   * joint angles computed from these are stable regardless of how the user
   * faces the camera — the key robustness win for front-view detection.
   */
  worldLandmarks: Landmark[];
  timestampMs: number;
}
