import type { Landmark } from "../pose/poseTypes";
import { POSE_LANDMARK } from "../pose/landmarkIndices";

const UPPER_BODY_CONNECTIONS: ReadonlyArray<readonly [number, number]> = [
  [POSE_LANDMARK.LEFT_SHOULDER, POSE_LANDMARK.RIGHT_SHOULDER],
  [POSE_LANDMARK.LEFT_SHOULDER, POSE_LANDMARK.LEFT_ELBOW],
  [POSE_LANDMARK.LEFT_ELBOW, POSE_LANDMARK.LEFT_WRIST],
  [POSE_LANDMARK.RIGHT_SHOULDER, POSE_LANDMARK.RIGHT_ELBOW],
  [POSE_LANDMARK.RIGHT_ELBOW, POSE_LANDMARK.RIGHT_WRIST],
];

/**
 * Draw the tracked upper-body skeleton onto the overlay canvas. `mirrored`
 * flips x to match a selfie-view (CSS-mirrored) video so joints stay aligned.
 */
export function drawPoseOverlay(
  ctx: CanvasRenderingContext2D,
  landmarks: Landmark[],
  mirrored: boolean,
): void {
  const { width, height } = ctx.canvas;
  ctx.clearRect(0, 0, width, height);
  // Local mappers: the mirror+denormalize formula is reused for every joint.
  const toX = (lm: Landmark) => (mirrored ? 1 - lm.x : lm.x) * width;
  const toY = (lm: Landmark) => lm.y * height;

  ctx.lineWidth = 4;
  ctx.strokeStyle = "#22d3ee";
  for (const [a, b] of UPPER_BODY_CONNECTIONS) {
    const from = landmarks[a];
    const to = landmarks[b];
    if (!from || !to) continue;
    ctx.beginPath();
    ctx.moveTo(toX(from), toY(from));
    ctx.lineTo(toX(to), toY(to));
    ctx.stroke();
  }

  ctx.fillStyle = "#a5f3fc";
  for (const lm of landmarks) {
    ctx.beginPath();
    ctx.arc(toX(lm), toY(lm), 5, 0, Math.PI * 2);
    ctx.fill();
  }
}
