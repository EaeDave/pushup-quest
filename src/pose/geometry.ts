export interface Point2D {
  x: number;
  y: number;
}

export interface Point3D extends Point2D {
  z: number;
}

/**
 * Angle at vertex `b` between segments b->a and b->c, in degrees [0, 180].
 * Returns NaN when either segment has zero length (degenerate input) so callers
 * can treat unreliable geometry as "no reading" instead of crashing.
 *
 * @example angleAtVertex({ x: 0, y: 1 }, { x: 0, y: 0 }, { x: 1, y: 0 }) // 90
 */
export function angleAtVertex(a: Point2D, b: Point2D, c: Point2D): number {
  const v1x = a.x - b.x;
  const v1y = a.y - b.y;
  const v2x = c.x - b.x;
  const v2y = c.y - b.y;
  const m1 = Math.hypot(v1x, v1y);
  const m2 = Math.hypot(v2x, v2y);
  if (m1 === 0 || m2 === 0) return NaN;
  const cos = (v1x * v2x + v1y * v2y) / (m1 * m2);
  // Clamp against floating-point drift outside [-1, 1] before acos.
  const clamped = Math.min(1, Math.max(-1, cos));
  return (Math.acos(clamped) * 180) / Math.PI;
}

/**
 * Angle at vertex `b` between segments b->a and b->c in 3D, in degrees [0, 180].
 * Run on MediaPipe world landmarks, where perspective is removed, so the elbow
 * angle is stable no matter how the user faces the camera. NaN on degenerate input.
 *
 * @example angleAtVertex3D({ x: 0, y: 1, z: 0 }, { x: 0, y: 0, z: 0 }, { x: 1, y: 0, z: 0 }) // 90
 */
export function angleAtVertex3D(a: Point3D, b: Point3D, c: Point3D): number {
  const v1x = a.x - b.x;
  const v1y = a.y - b.y;
  const v1z = a.z - b.z;
  const v2x = c.x - b.x;
  const v2y = c.y - b.y;
  const v2z = c.z - b.z;
  const m1 = Math.hypot(v1x, v1y, v1z);
  const m2 = Math.hypot(v2x, v2y, v2z);
  if (m1 === 0 || m2 === 0) return NaN;
  const cos = (v1x * v2x + v1y * v2y + v1z * v2z) / (m1 * m2);
  const clamped = Math.min(1, Math.max(-1, cos));
  return (Math.acos(clamped) * 180) / Math.PI;
}
