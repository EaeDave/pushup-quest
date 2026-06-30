import type { RefObject } from "react";
import type { CameraStatus } from "../hooks/useCamera";
import type { DetectionStatus } from "../hooks/usePushupDetection";

interface CameraViewProps {
  videoRef: RefObject<HTMLVideoElement | null>;
  canvasRef: RefObject<HTMLCanvasElement | null>;
  cameraStatus: CameraStatus;
  detectionStatus: DetectionStatus;
  errorMessage: string | null;
}

interface OverlayMessage {
  title: string;
  detail?: string;
}

/** Pick a blocking status message, or null once detection is live. */
function overlayFor(
  cameraStatus: CameraStatus,
  detectionStatus: DetectionStatus,
  errorMessage: string | null,
): OverlayMessage | null {
  if (cameraStatus === "starting") return { title: "Iniciando câmera…" };
  if (cameraStatus === "denied") {
    return {
      title: "Permissão de câmera negada",
      detail: "Habilite a câmera nas configurações do navegador e recarregue a página.",
    };
  }
  if (cameraStatus === "error") {
    return { title: "Erro ao acessar a câmera", detail: errorMessage ?? undefined };
  }
  if (detectionStatus === "loading") return { title: "Carregando modelo de IA…" };
  if (detectionStatus === "error") {
    return {
      title: "Falha ao carregar o detector de pose",
      detail: "Verifique sua conexão e recarregue a página.",
    };
  }
  return null;
}

export function CameraView({
  videoRef,
  canvasRef,
  cameraStatus,
  detectionStatus,
  errorMessage,
}: CameraViewProps) {
  const overlay = overlayFor(cameraStatus, detectionStatus, errorMessage);
  return (
    <div className="relative h-full w-full overflow-hidden bg-black">
      {/* -scale-x-100 mirrors the feed (selfie view); the overlay mirrors its
          own coordinates to match, so both stay aligned. */}
      <video
        ref={videoRef}
        playsInline
        muted
        className="absolute inset-0 h-full w-full -scale-x-100 object-cover"
      />
      <canvas ref={canvasRef} className="absolute inset-0 h-full w-full object-cover" />
      {overlay && (
        <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 bg-black/70 p-6 text-center">
          <p className="text-lg font-semibold text-white">{overlay.title}</p>
          {overlay.detail && <p className="text-sm text-slate-300">{overlay.detail}</p>}
        </div>
      )}
    </div>
  );
}
