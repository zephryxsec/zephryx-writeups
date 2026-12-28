/** A line that leaves flat, bends, and arrives flat. `at(u)` is the point at 0 to 1 along it. */
export function curve(a: number, b: number, c: number, d: number) {
  const k = c - a;
  const [x1, x2] = [a + k * 0.5, c - k * 0.45];
  return {
    d: `M${a} ${b.toFixed(1)}C${x1.toFixed(1)} ${b.toFixed(1)} ${x2.toFixed(1)} ${d.toFixed(1)} ${c} ${d.toFixed(1)}`,
    at(u: number) {
      const v = 1 - u;
      const [p, q, r, s] = [v * v * v, 3 * v * v * u, 3 * v * u * u, u * u * u];
      return { x: p * a + q * x1 + r * x2 + s * c, y: (p + q) * b + (r + s) * d };
    },
  };
}
