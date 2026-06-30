import { beforeEach, describe, expect, it } from "vitest";
import { useGameStore } from "./gameStore";
import { MONSTER_BASE_HP } from "./monsters";

const rep = () => useGameStore.getState().registerRep();

describe("game store", () => {
  beforeEach(() => useGameStore.getState().reset());

  it("starts with a 5 HP monster at level 1", () => {
    const s = useGameStore.getState();
    expect(s.monster.maxHp).toBe(MONSTER_BASE_HP);
    expect(s.monster.hp).toBe(MONSTER_BASE_HP);
    expect(s.level).toBe(1);
    expect(s.xp).toBe(0);
  });

  it("deals 1 damage and awards XP per rep", () => {
    rep();
    const s = useGameStore.getState();
    expect(s.monster.hp).toBe(MONSTER_BASE_HP - 1);
    expect(s.xp).toBe(10);
    expect(s.totalReps).toBe(1);
    expect(s.lastEvent).toBe("hit");
  });

  it("defeats the monster on the 5th rep and spawns a tougher one", () => {
    for (let i = 0; i < MONSTER_BASE_HP; i++) rep();
    const s = useGameStore.getState();
    expect(s.monstersDefeated).toBe(1);
    expect(s.lastEvent).toBe("defeat");
    expect(s.monster.maxHp).toBe(MONSTER_BASE_HP + 1);
    expect(s.monster.hp).toBe(MONSTER_BASE_HP + 1);
  });

  it("reaches level 2 after the first kill (5*10 + 50 = 100 XP)", () => {
    for (let i = 0; i < MONSTER_BASE_HP; i++) rep();
    const s = useGameStore.getState();
    expect(s.level).toBe(2);
    expect(s.xp).toBe(0);
  });

  it("never drives monster HP below zero", () => {
    for (let i = 0; i < 20; i++) rep();
    expect(useGameStore.getState().monster.hp).toBeGreaterThanOrEqual(0);
  });
});
