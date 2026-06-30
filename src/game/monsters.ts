export interface Monster {
  name: string;
  maxHp: number;
  hp: number;
}

export const MONSTER_BASE_HP = 5;

const MONSTER_NAMES = ["Slime", "Goblin", "Imp", "Kobold", "Wraith", "Golem"] as const;

/**
 * Spawn the Nth monster of a run (0-based). The first monster has 5 HP per the
 * MVP spec; each later monster gains 1 HP so the wall scales gently.
 */
export function spawnMonster(index: number): Monster {
  if (index < 0 || !Number.isInteger(index)) {
    throw new Error(`invalid monster index: received ${index}, expected a non-negative integer`);
  }
  const name = MONSTER_NAMES[index % MONSTER_NAMES.length]!;
  const maxHp = MONSTER_BASE_HP + index;
  return { name, maxHp, hp: maxHp };
}
