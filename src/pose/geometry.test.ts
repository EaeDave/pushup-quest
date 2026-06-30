import { describe, expect, it } from "vitest";
import { angleAtVertex } from "./geometry";

describe("angleAtVertex", () => {
  it("measures a right angle as 90 degrees", () => {
    expect(angleAtVertex({ x: 0, y: 1 }, { x: 0, y: 0 }, { x: 1, y: 0 })).toBeCloseTo(90);
  });

  it("measures a straight line as 180 degrees", () => {
    expect(angleAtVertex({ x: -1, y: 0 }, { x: 0, y: 0 }, { x: 1, y: 0 })).toBeCloseTo(180);
  });

  it("measures a folded-back segment as 0 degrees", () => {
    expect(angleAtVertex({ x: 1, y: 0 }, { x: 0, y: 0 }, { x: 1, y: 0 })).toBeCloseTo(0);
  });

  it("returns NaN for a degenerate (zero-length) segment", () => {
    expect(angleAtVertex({ x: 0, y: 0 }, { x: 0, y: 0 }, { x: 1, y: 0 })).toBeNaN();
  });
});
