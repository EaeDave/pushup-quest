import type { Landmark } from "./poseTypes";
import { POSE_LANDMARK } from "./landmarkIndices";
import { angleAtVertex } from "./geometry";

/** Below this landmark visibility, a joint reading is treated as unreliable. */
export const MIN_LANDMARK_VISIBILITY = 0.5;

function jointAngle(
  landmarks: Landmark[],
  shoulderIdx: number,
  elbowIdx: number,
  wristIdx: number,
): number {
  const shoulder = landmarks[shoulderIdx];
  const elbow = landmarks[elbowIdx];
  const wrist = landmarks[wristIdx];
  if (!shoulder || !elbow || !wrist) return NaN;
  for (const joint of [shoulder, elbow, wrist]) {
    if ((joint.visibility ?? 1) < MIN_LANDMARK_VISIBILITY) return NaN;
  }
  return angleAtVertex(shoulder, elbow, wrist);
}

/**
 * Mean elbow angle (degrees) across whichever arms are reliably visible.
 * Front-view pushups extend the elbows near the top (~160-180) and bend them at
 * the bottom (~70-100), so this angle is the rep signal. Returns NaN when
 * neither arm clears the visibility threshold.
 */
export function elbowAngleDegrees(landmarks: Landmark[]): number {
  const left = jointAngle(
    landmarks,
    POSE_LANDMARK.LEFT_SHOULDER,
    POSE_LANDMARK.LEFT_ELBOW,
    POSE_LANDMARK.LEFT_WRIST,
  );
  const right = jointAngle(
    landmarks,
    POSE_LANDMARK.RIGHT_SHOULDER,
    POSE_LANDMARK.RIGHT_ELBOW,
    POSE_LANDMARK.RIGHT_WRIST,
  );
  const valid = [left, right].filter((angle) => !Number.isNaN(angle));
  if (valid.length === 0) return NaN;
  return valid.reduce((sum, angle) => sum + angle, 0) / valid.length;
}
