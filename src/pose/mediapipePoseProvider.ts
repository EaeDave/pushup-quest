import { FilesetResolver, PoseLandmarker } from "@mediapipe/tasks-vision";
import type { PoseProvider } from "./poseProvider";
import type { Landmark, PoseFrame } from "./poseTypes";
import { POSE_MODEL_URL, POSE_WASM_PATH } from "./poseConfig";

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
      const pose = landmarker.detectForVideo(video, timestampMs).landmarks[0];
      if (!pose) return null;
      const landmarks: Landmark[] = pose.map((point) => ({
        x: point.x,
        y: point.y,
        z: point.z,
        visibility: point.visibility,
      }));
      const frame: PoseFrame = { landmarks, timestampMs };
      return frame;
    },

    close() {
      landmarker?.close();
      landmarker = null;
    },
  };
}
