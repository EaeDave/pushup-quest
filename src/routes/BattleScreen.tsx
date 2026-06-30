import { useMemo, useRef, useState } from "react";
import { useGameStore } from "../game/gameStore";
import { xpToNextLevel } from "../game/progression";
import { createMediapipePoseProvider } from "../pose/mediapipePoseProvider";
import type { PushupPhase } from "../pose/pushupDetector";
import { useCamera } from "../hooks/useCamera";
import { usePushupDetection, type DetectionFrame } from "../hooks/usePushupDetection";
import { drawPoseOverlay } from "../ui/poseOverlay";
import { CameraView } from "../ui/CameraView";
import { MonsterCard } from "../ui/MonsterCard";
import { XpBar } from "../ui/XpBar";
import { StatStrip } from "../ui/StatStrip";

interface DetectSnapshot {
  angle: number;
  phase: PushupPhase;
  inPosition: boolean;
}

function renderOverlay(
  canvas: HTMLCanvasElement | null,
  video: HTMLVideoElement | null,
  data: DetectionFrame,
): void {
  if (!canvas || !video || !video.videoWidth) return;
  if (canvas.width !== video.videoWidth) {
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
  }
  const ctx = canvas.getContext("2d");
  if (ctx) drawPoseOverlay(ctx, data.frame.landmarks, true);
}

function detectionHint(status: string, detect: DetectSnapshot | null): string {
  if (status !== "running") return "Preparando o detector…";
  if (!detect || !detect.inPosition) {
    return "Fique de frente, com os dois braços visíveis, em posição de prancha.";
  }
  const angle = Number.isNaN(detect.angle) ? "—" : `${detect.angle}°`;
  return `Cotovelo ${angle} · ${detect.phase === "down" ? "suba para atacar!" : "desça!"}`;
}

export function BattleScreen() {
  // One provider instance for the screen's lifetime; the hook owns init/close.
  const provider = useMemo(() => createMediapipePoseProvider(), []);
  const { videoRef, status: cameraStatus, errorMessage } = useCamera();
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [detect, setDetect] = useState<DetectSnapshot | null>(null);

  const monster = useGameStore((s) => s.monster);
  const level = useGameStore((s) => s.level);
  const xp = useGameStore((s) => s.xp);
  const totalReps = useGameStore((s) => s.totalReps);
  const monstersDefeated = useGameStore((s) => s.monstersDefeated);
  const lastEvent = useGameStore((s) => s.lastEvent);
  const registerRep = useGameStore((s) => s.registerRep);

  const detectionStatus = usePushupDetection({
    videoRef,
    provider,
    enabled: cameraStatus === "ready",
    onRep: registerRep,
    onFrame: (data) => {
      renderOverlay(canvasRef.current, videoRef.current, data);
      setDetect({
        angle: Number.isNaN(data.elbowAngle) ? NaN : Math.round(data.elbowAngle),
        phase: data.phase,
        inPosition: data.inPosition,
      });
    },
  });

  return (
    <main className="relative mx-auto flex h-[100dvh] max-w-md flex-col">
      <div className="absolute inset-0">
        <CameraView
          videoRef={videoRef}
          canvasRef={canvasRef}
          cameraStatus={cameraStatus}
          detectionStatus={detectionStatus}
          errorMessage={errorMessage}
        />
      </div>

      <header className="relative z-10 space-y-2 p-4">
        <XpBar xp={xp} xpToNext={xpToNextLevel(level)} level={level} />
        <StatStrip totalReps={totalReps} monstersDefeated={monstersDefeated} />
      </header>

      <div className="relative z-10 mt-auto space-y-3 p-4">
        <MonsterCard monster={monster} lastEvent={lastEvent} hitKey={totalReps} />
        <p className="text-center text-sm text-slate-300">
          {detectionHint(detectionStatus, detect)}
        </p>
      </div>
    </main>
  );
}
