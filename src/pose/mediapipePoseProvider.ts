import { FilesetResolver, PoseLandmarker } from "@mediapipe/tasks-vision";
import type { PoseProvider } from "./poseProvider";
import type { Landmark, PoseFrame } from "./poseTypes";
import { POSE_MODEL_URL, POSE_WASM_PATH } from "./poseConfig";

interface RawLandmark {
  x: number;
  y: number;
  z: number;
  visibility?: number;
}

// Adapter from MediaPipe's landmark shape to ours, used for both the image-space
// and world-space landmark arrays.
function toLandmark(point: RawLandmark): Landmark {
  return { x: point.x, y: point.y, z: point.z, visibility: point.visibility };
}

/** PoseProvider backed by MediaPipe Pose Landmarker running in the browser. */
export function createMediapipePoseProvider(): PoseProvider {
  let landmarker: PoseLandmarker | null = null;

  return {
    async init() {
      if (landmarker) return;
      const fileset = await FilesetResolver.forVisionTasks(POSE_WASM_PATH);
      landmarker = await PoseLandmarker.createFromOptions(fileset, {
        baseOptions: { modelAssetPath: POSE_MODEL_URL, delegate: "GPU" },
        runningMode: "VIDEO",
        numPoses: 1,
      });
    },

    detect(video, timestampMs) {
      if (!landmarker) {
        throw new Error("pose provider not initialized: call init() before detect()");
      }
      const result = landmarker.detectForVideo(video, timestampMs);
      const pose = result.landmarks[0];
      const worldPose = result.worldLandmarks[0];
      if (!pose || !worldPose) return null;
      const frame: PoseFrame = {
        landmarks: pose.map(toLandmark),
        worldLandmarks: worldPose.map(toLandmark),
        timestampMs,
      };
      return frame;
    },

    close() {
      landmarker?.close();
      landmarker = null;
    },
  };
}
