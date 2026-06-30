interface HpBarProps {
  hp: number;
  maxHp: number;
}

export function HpBar({ hp, maxHp }: HpBarProps) {
  const pct = maxHp > 0 ? Math.max(0, Math.min(100, (hp / maxHp) * 100)) : 0;
  return (
    <div className="w-full">
      <div className="flex justify-between text-xs font-semibold text-red-200">
        <span>HP</span>
        <span>
          {hp}/{maxHp}
        </span>
      </div>
      <div className="mt-1 h-4 w-full overflow-hidden rounded-full bg-black/40 ring-1 ring-white/10">
        <div
          className="h-full rounded-full transition-[width] duration-300"
          style={{ width: `${pct}%`, background: "linear-gradient(90deg,#dc2626,#fb7185)" }}
        />
      </div>
    </div>
  );
}
