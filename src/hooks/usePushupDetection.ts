import { useEffect, useRef, useState } from "react";
import type { RefObject } from "react";
import type { PoseProvider } from "../pose/poseProvider";
import type { PoseFrame } from "../pose/poseTypes";
import { createPushupDetector, type PushupPhase } from "../pose/pushupDetector";
import { DETECT_INTERVAL_MS, PUSHUP_CONFIG } from "../pose/poseConfig";

export type DetectionStatus = "idle" | "loading" | "running" | "error";

export interface DetectionFrame {
  frame: PoseFrame;
  /** Smoothed elbow angle (deg), NaN when not measurable. */
  elbowAngle: number;
  phase: PushupPhase;
  /** Both arms tracked well enough to count reps. */
  inPosition: boolean;
}

interface DetectionOptions {
  videoRef: RefObject<HTMLVideoElement | null>;
  provider: PoseProvider;
  enabled: boolean;
  onRep: () => void;
  onFrame?: (data: DetectionFrame) => void;
}

/**
 * Run the per-frame loop: detect a pose and feed it to the hardened pushup
 * detector, reporting counted reps. Decoupled from rendering so the camera layer
 * never touches game state directly. Callbacks are read through refs so the rAF
 * loop is not torn down and rebuilt on every parent render.
 */
export function usePushupDetection(options: DetectionOptions): DetectionStatus {
  const { videoRef, provider, enabled, onRep, onFrame } = options;
  const onRepRef = useRef(onRep);
  const onFrameRef = useRef(onFrame);
  onRepRef.current = onRep;
  onFrameRef.current = onFrame;

  const [status, setStatus] = useState<DetectionStatus>("idle");

  useEffect(() => {
    if (!enabled) return;
    let active = true;
    let rafId = 0;
    let lastDetectMs = Number.NEGATIVE_INFINITY;
    const detector = createPushupDetector(PUSHUP_CONFIG);

    function tick(now: number) {
      if (!active) return;
      rafId = requestAnimationFrame(tick);
      const video = videoRef.current;
      if (!video || video.readyState < 2 || now - lastDetectMs < DETECT_INTERVAL_MS) return;
      lastDetectMs = now;
      const frame = provider.detect(video, now);
      if (!frame) return;
      const result = detector.update(frame, now);
      if (result.counted) onRepRef.current();
      onFrameRef.current?.({
        frame,
        elbowAngle: result.elbowAngle,
        phase: result.phase,
        inPosition: result.inPosition,
      });
    }

    setStatus("loading");
    provider
      .init()
      .then(() => {
        if (!active) return;
        setStatus("running");
        rafId = requestAnimationFrame(tick);
      })
      .catch(() => {
        if (active) setStatus("error");
      });

    return () => {
      active = false;
      cancelAnimationFrame(rafId);
      provider.close();
    };
  }, [enabled, provider, videoRef]);

  return status;
}
