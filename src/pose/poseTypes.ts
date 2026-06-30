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
  landmarks: Landmark[];
  timestampMs: number;
}
