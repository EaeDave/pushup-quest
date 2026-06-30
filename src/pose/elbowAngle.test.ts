import { describe, expect, it } from "vitest";
import { elbowAngleDegrees, MIN_LANDMARK_VISIBILITY } from "./elbowAngle";
import { POSE_LANDMARK } from "./landmarkIndices";
import type { Landmark } from "./poseTypes";

function emptyPose(): Landmark[] {
  return Array.from({ length: 33 }, () => ({ x: 0, y: 0, z: 0, visibility: 1 }));
}

function setJoint(pose: Landmark[], idx: number, x: number, y: number, visibility = 1): void {
  pose[idx] = { x, y, z: 0, visibility };
}

describe("elbowAngleDegrees", () => {
  it("returns 90 for a right-angled, fully visible left arm", () => {
    const pose = emptyPose();
    setJoint(pose, POSE_LANDMARK.LEFT_SHOULDER, 0, 0);
    setJoint(pose, POSE_LANDMARK.LEFT_ELBOW, 0, 1);
    setJoint(pose, POSE_LANDMARK.LEFT_WRIST, 1, 1);
    // hide the right arm so only the left contributes
    setJoint(pose, POSE_LANDMARK.RIGHT_SHOULDER, 0, 0, 0);
    setJoint(pose, POSE_LANDMARK.RIGHT_ELBOW, 0, 0, 0);
    setJoint(pose, POSE_LANDMARK.RIGHT_WRIST, 0, 0, 0);
    expect(elbowAngleDegrees(pose)).toBeCloseTo(90);
  });

  it("averages both arms when both are visible", () => {
    const pose = emptyPose();
    // left arm straight (180)
    setJoint(pose, POSE_LANDMARK.LEFT_SHOULDER, -1, 0);
    setJoint(pose, POSE_LANDMARK.LEFT_ELBOW, 0, 0);
    setJoint(pose, POSE_LANDMARK.LEFT_WRIST, 1, 0);
    // right arm right-angled (90)
    setJoint(pose, POSE_LANDMARK.RIGHT_SHOULDER, 0, 0);
    setJoint(pose, POSE_LANDMARK.RIGHT_ELBOW, 0, 1);
    setJoint(pose, POSE_LANDMARK.RIGHT_WRIST, 1, 1);
    expect(elbowAngleDegrees(pose)).toBeCloseTo(135);
  });

  it("ignores arms below the visibility threshold", () => {
    const pose = emptyPose();
    setJoint(pose, POSE_LANDMARK.LEFT_SHOULDER, -1, 0);
    setJoint(pose, POSE_LANDMARK.LEFT_ELBOW, 0, 0);
    setJoint(pose, POSE_LANDMARK.LEFT_WRIST, 1, 0);
    const lowVis = MIN_LANDMARK_VISIBILITY - 0.1;
    setJoint(pose, POSE_LANDMARK.RIGHT_SHOULDER, 0, 0, lowVis);
    setJoint(pose, POSE_LANDMARK.RIGHT_ELBOW, 0, 1, lowVis);
    setJoint(pose, POSE_LANDMARK.RIGHT_WRIST, 1, 1, lowVis);
    expect(elbowAngleDegrees(pose)).toBeCloseTo(180);
  });

  it("returns NaN when no arm is reliable", () => {
    const pose = emptyPose().map((lm) => ({ ...lm, visibility: 0 }));
    expect(elbowAngleDegrees(pose)).toBeNaN();
  });
});
