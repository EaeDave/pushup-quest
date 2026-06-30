interface StatStripProps {
  totalReps: number;
  monstersDefeated: number;
}

export function StatStrip({ totalReps, monstersDefeated }: StatStripProps) {
  return (
    <div className="flex gap-4 text-xs font-medium text-slate-300">
      <span>💪 {totalReps} flexões</span>
      <span>☠️ {monstersDefeated} derrotados</span>
    </div>
  );
}
