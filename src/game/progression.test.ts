import { describe, expect, it } from "vitest";
import { gainXp, xpToNextLevel, type LevelProgress } from "./progression";

describe("xpToNextLevel", () => {
  it("scales linearly with level", () => {
    expect(xpToNextLevel(1)).toBe(100);
    expect(xpToNextLevel(3)).toBe(300);
  });

  it("rejects a level below 1", () => {
    expect(() => xpToNextLevel(0)).toThrow(/expected an integer >= 1/);
  });
});

describe("gainXp", () => {
  const start: LevelProgress = { level: 1, xp: 0 };

  it("accumulates xp below the threshold without leveling", () => {
    expect(gainXp(start, 40)).toEqual({ level: 1, xp: 40 });
  });

  it("levels up and carries the remainder", () => {
    expect(gainXp({ level: 1, xp: 80 }, 30)).toEqual({ level: 2, xp: 10 });
  });

  it("cascades multiple level-ups from one large gain", () => {
    // 100 (L1) + 200 (L2) = 300 to reach L3, remainder 50
    expect(gainXp(start, 350)).toEqual({ level: 3, xp: 50 });
  });

  it("rejects negative xp", () => {
    expect(() => gainXp(start, -1)).toThrow(/expected >= 0/);
  });
});
