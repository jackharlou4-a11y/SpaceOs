export function body(x: number, y: number, m: number, vx = 0, vy = 0) {
  return { x, y, m, vx, vy, trail: [] as number[][] };
}
export type Body = ReturnType<typeof body>;
export const radius = (b: Body) => Math.cbrt(b.m) * 1.9 + 2;
// Symplectic Euler, G = 1. Inelastic merging conserves momentum.
export function step(bodies: Body[], dt: number) {
  for (let i = 0; i < bodies.length; i++) {
    const a = bodies[i];
    for (let j = i + 1; j < bodies.length; j++) {
      const b = bodies[j],
        x = b.x - a.x,
        y = b.y - a.y,
        d = Math.hypot(x, y);
      if (d < radius(a) + radius(b)) {
        const m = a.m + b.m;
        for (const k of ["x", "y", "vx", "vy"] as const)
          a[k] = (a[k] * a.m + b[k] * b.m) / m;
        a.m = m;
        bodies.splice(j--, 1);
        continue;
      }
      const f = dt / (d * d * d);
      a.vx += x * f * b.m;
      a.vy += y * f * b.m;
      b.vx -= x * f * a.m;
      b.vy -= y * f * a.m;
    }
  }
  for (let b of bodies) {
    b.x += b.vx * dt;
    b.y += b.vy * dt;
  }
}
