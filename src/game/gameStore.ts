import { create } from "zustand";
import { spawnMonster, type Monster } from "./monsters";
import { gainXp, XP_PER_KILL, XP_PER_REP } from "./progression";

export type BattleEvent = "hit" | "defeat";

export interface GameState {
  monster: Monster;
  monstersDefeated: number;
  level: number;
  xp: number;
  totalReps: number;
  /** What the last rep caused, for transient UI feedback (cleared on reset). */
  lastEvent: BattleEvent | null;
  /** Apply one detected pushup: damage the monster, award XP, handle defeat. */
  registerRep: () => void;
  reset: () => void;
}

type RunState = Omit<GameState, "registerRep" | "reset">;

function freshRun(): RunState {
  return {
    monster: spawnMonster(0),
    monstersDefeated: 0,
    level: 1,
    xp: 0,
    totalReps: 0,
    lastEvent: null,
  };
}

export const useGameStore = create<GameState>((set) => ({
  ...freshRun(),
  registerRep: () =>
    set((s): Partial<GameState> => {
      const totalReps = s.totalReps + 1;
      const hp = Math.max(0, s.monster.hp - 1);
      let progress = gainXp({ level: s.level, xp: s.xp }, XP_PER_REP);

      if (hp > 0) {
        return {
          monster: { ...s.monster, hp },
          totalReps,
          level: progress.level,
          xp: progress.xp,
          lastEvent: "hit",
        };
      }

      // Monster defeated: bonus XP, then the next (slightly tougher) monster.
      const monstersDefeated = s.monstersDefeated + 1;
      progress = gainXp(progress, XP_PER_KILL);
      return {
        monster: spawnMonster(monstersDefeated),
        monstersDefeated,
        totalReps,
        level: progress.level,
        xp: progress.xp,
        lastEvent: "defeat",
      };
    }),
  reset: () => set(freshRun()),
}));
