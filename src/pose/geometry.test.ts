import { describe, expect, it } from "vitest";
import { angleAtVertex, angleAtVertex3D } from "./geometry";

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

describe("angleAtVertex3D", () => {
  it("measures a right angle as 90 degrees", () => {
    const angle = angleAtVertex3D({ x: 0, y: 1, z: 0 }, { x: 0, y: 0, z: 0 }, { x: 1, y: 0, z: 0 });
    expect(angle).toBeCloseTo(90);
  });

  it("measures a straight arm as 180 degrees", () => {
    const angle = angleAtVertex3D({ x: 0, y: 1, z: 0 }, { x: 0, y: 0, z: 0 }, { x: 0, y: -1, z: 0 });
    expect(angle).toBeCloseTo(180);
  });

  it("uses the depth axis (foreshortening-safe)", () => {
    // Segments along y and along z meet at a right angle even though they would
    // project onto the same 2D point from the front.
    const angle = angleAtVertex3D({ x: 0, y: 1, z: 0 }, { x: 0, y: 0, z: 0 }, { x: 0, y: 0, z: 1 });
    expect(angle).toBeCloseTo(90);
  });

  it("returns NaN for a degenerate segment", () => {
    expect(angleAtVertex3D({ x: 0, y: 0, z: 0 }, { x: 0, y: 0, z: 0 }, { x: 1, y: 0, z: 0 })).toBeNaN();
  });
});
