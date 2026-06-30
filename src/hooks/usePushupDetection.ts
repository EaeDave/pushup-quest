import { useEffect, useRef, useState } from "react";
import type { RefObject } from "react";
import type { PoseProvider } from "../pose/poseProvider";
import type { PoseFrame } from "../pose/poseTypes";
import { elbowAngleDegrees } from "../pose/elbowAngle";
import { createRepCounter } from "../pose/repCounter";
import { DETECT_INTERVAL_MS, REP_COUNTER_CONFIG } from "../pose/poseConfig";

export type DetectionStatus = "idle" | "loading" | "running" | "error";

export interface DetectionFrame {
  frame: PoseFrame;
  elbowAngle: number;
}

interface DetectionOptions {
  videoRef: RefObject<HTMLVideoElement | null>;
  provider: PoseProvider;
  enabled: boolean;
  onRep: () => void;
  onFrame?: (data: DetectionFrame) => void;
}

/**
 * Run the per-frame loop: detect a pose, convert it to an elbow angle, feed the
 * rep counter, and report counted reps. Decoupled from rendering so the camera
 * layer never touches game state directly. Callbacks are read through refs so
 * the rAF loop is not torn down and rebuilt on every parent render.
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
    const counter = createRepCounter(REP_COUNTER_CONFIG);

    function tick(now: number) {
      if (!active) return;
      rafId = requestAnimationFrame(tick);
      const video = videoRef.current;
      if (!video || video.readyState < 2 || now - lastDetectMs < DETECT_INTERVAL_MS) return;
      lastDetectMs = now;
      const frame = provider.detect(video, now);
      if (!frame) return;
      const elbowAngle = elbowAngleDegrees(frame.landmarks);
      if (counter.update(elbowAngle, now).counted) onRepRef.current();
      onFrameRef.current?.({ frame, elbowAngle });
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
