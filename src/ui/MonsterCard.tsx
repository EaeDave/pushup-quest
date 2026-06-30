import type { Monster } from "../game/monsters";
import type { BattleEvent } from "../game/gameStore";
import { HpBar } from "./HpBar";

const MONSTER_EMOJI: Record<string, string> = {
  Slime: "🟢",
  Goblin: "👺",
  Imp: "😈",
  Kobold: "🦎",
  Wraith: "👻",
  Golem: "🗿",
};

interface MonsterCardProps {
  monster: Monster;
  lastEvent: BattleEvent | null;
  /** Changes on every rep so remounting restarts the reaction animation. */
  hitKey: number;
}

export function MonsterCard({ monster, lastEvent, hitKey }: MonsterCardProps) {
  const emoji = MONSTER_EMOJI[monster.name] ?? "👾";
  const reaction = lastEvent === "defeat" ? "animate-defeat" : lastEvent === "hit" ? "animate-hit" : "";
  return (
    <div className="rounded-2xl bg-white/5 p-4 ring-1 ring-white/10 backdrop-blur">
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-bold text-white">{monster.name}</h2>
        {lastEvent === "defeat" && (
          <span className="text-xs font-semibold text-emerald-300">Derrotado! Próximo…</span>
        )}
      </div>
      <div key={hitKey} className={`my-3 text-center text-7xl ${reaction}`}>
        {emoji}
      </div>
      <HpBar hp={monster.hp} maxHp={monster.maxHp} />
    </div>
  );
}
