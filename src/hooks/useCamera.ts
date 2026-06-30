import { useEffect, useRef, useState } from "react";
import type { RefObject } from "react";

export type CameraStatus = "starting" | "ready" | "denied" | "error";

export interface CameraHandle {
  videoRef: RefObject<HTMLVideoElement | null>;
  status: CameraStatus;
  errorMessage: string | null;
}

/**
 * Open the front-facing ("user") camera and bind its stream to a video
 * element. Tracks are stopped on unmount so the camera indicator turns off.
 */
export function useCamera(): CameraHandle {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const [status, setStatus] = useState<CameraStatus>("starting");
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    let stream: MediaStream | null = null;
    let cancelled = false;

    async function start() {
      try {
        stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: "user", width: { ideal: 640 }, height: { ideal: 480 } },
          audio: false,
        });
        const video = videoRef.current;
        if (cancelled || !video) {
          stream.getTracks().forEach((track) => track.stop());
          return;
        }
        video.srcObject = stream;
        await video.play();
        setStatus("ready");
      } catch (err) {
        const denied = err instanceof DOMException && err.name === "NotAllowedError";
        setStatus(denied ? "denied" : "error");
        setErrorMessage(err instanceof Error ? err.message : String(err));
      }
    }

    void start();
    return () => {
      cancelled = true;
      stream?.getTracks().forEach((track) => track.stop());
    };
  }, []);

  return { videoRef, status, errorMessage };
}
