export const XP_PER_REP = 10;
export const XP_PER_KILL = 50;

export interface LevelProgress {
  level: number;
  xp: number;
}

/** XP required to advance from `level` to the next one. */
export function xpToNextLevel(level: number): number {
  if (level < 1 || !Number.isInteger(level)) {
    throw new Error(`invalid level: received ${level}, expected an integer >= 1`);
  }
  return level * 100;
}

/**
 * Add `amount` XP and cascade any level-ups, carrying the remainder. Pure: the
 * game store delegates here so leveling stays testable without React.
 *
 * @example gainXp({ level: 1, xp: 80 }, 30) // { level: 2, xp: 10 }
 */
export function gainXp(progress: LevelProgress, amount: number): LevelProgress {
  if (amount < 0) {
    throw new Error(`invalid xp amount: received ${amount}, expected >= 0`);
  }
  let { level, xp } = progress;
  xp += amount;
  while (xp >= xpToNextLevel(level)) {
    xp -= xpToNextLevel(level);
    level += 1;
  }
  return { level, xp };
}
