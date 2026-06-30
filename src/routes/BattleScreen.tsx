import { useMemo, useRef, useState } from "react";
import { useGameStore } from "../game/gameStore";
import { xpToNextLevel } from "../game/progression";
import { createMediapipePoseProvider } from "../pose/mediapipePoseProvider";
import { useCamera } from "../hooks/useCamera";
import { usePushupDetection, type DetectionFrame } from "../hooks/usePushupDetection";
import { drawPoseOverlay } from "../ui/poseOverlay";
import { CameraView } from "../ui/CameraView";
import { MonsterCard } from "../ui/MonsterCard";
import { XpBar } from "../ui/XpBar";
import { StatStrip } from "../ui/StatStrip";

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

export function BattleScreen() {
  // One provider instance for the screen's lifetime; the hook owns init/close.
  const provider = useMemo(() => createMediapipePoseProvider(), []);
  const { videoRef, status: cameraStatus, errorMessage } = useCamera();
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [elbowAngle, setElbowAngle] = useState<number | null>(null);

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
      setElbowAngle(Number.isNaN(data.elbowAngle) ? null : Math.round(data.elbowAngle));
    },
  });

  const hint =
    detectionStatus !== "running"
      ? "Preparando o detector…"
      : elbowAngle === null
        ? "Fique de frente para a câmera, em posição de prancha."
        : `Cotovelo: ${elbowAngle}° — desça e suba para atacar!`;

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
        <p className="text-center text-sm text-slate-300">{hint}</p>
      </div>
    </main>
  );
}
