interface XpBarProps {
  xp: number;
  xpToNext: number;
  level: number;
}

export function XpBar({ xp, xpToNext, level }: XpBarProps) {
  const pct = xpToNext > 0 ? Math.max(0, Math.min(100, (xp / xpToNext) * 100)) : 0;
  return (
    <div className="w-full">
      <div className="flex justify-between text-xs font-semibold text-cyan-200">
        <span>Nível {level}</span>
        <span>
          {xp}/{xpToNext} XP
        </span>
      </div>
      <div className="mt-1 h-3 w-full overflow-hidden rounded-full bg-black/40 ring-1 ring-white/10">
        <div
          className="h-full rounded-full transition-[width] duration-300"
          style={{ width: `${pct}%`, background: "linear-gradient(90deg,#06b6d4,#34d399)" }}
        />
      </div>
    </div>
  );
}
