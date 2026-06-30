import type { PoseFrame } from "./poseTypes";

/**
 * Pose estimation seam. MediaPipe is the default implementation; keeping the
 * game loop behind this interface lets us drop in MoveNet (TF.js) later for
 * low-end Android without touching detection or game logic.
 */
export interface PoseProvider {
  /** Load model + runtime. Must resolve before {@link PoseProvider.detect}. */
  init(): Promise<void>;
  /** Detect a single pose on the current video frame, or null if none found. */
  detect(video: HTMLVideoElement, timestampMs: number): PoseFrame | null;
  /** Release native resources. Safe to call before init or more than once. */
  close(): void;
}
