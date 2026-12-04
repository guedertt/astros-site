// Contas pequenas usadas pelo filme inteiro.

export const clamp = (x: number, a = 0, b = 1): number => Math.max(a, Math.min(b, x));
export const lerp = (a: number, b: number, u: number): number => a + (b - a) * u;

/** Degrau suave: 0 antes de a, 1 depois de b. Aceita a > b (degrau que desce). */
export const suave = (a: number, b: number, x: number): number => {
  const u = clamp((x - a) / (b - a));
  return u * u * (3 - 2 * u);
};

/** Acelera e desacelera (cubica). */
export const vaivem = (u: number): number => (u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2);

/** Curva de Hermite entre dois pontos com a inclinacao de cada um: junta trechos sem tranco. */
export function hermite(x0: number, y0: number, m0: number, x1: number, y1: number, m1: number, x: number): number {
  const h = x1 - x0;
  const s = clamp((x - x0) / h);
  const s2 = s * s;
  const s3 = s2 * s;
  return (2 * s3 - 3 * s2 + 1) * y0 + (s3 - 2 * s2 + s) * h * m0 + (-2 * s3 + 3 * s2) * y1 + (s3 - s2) * h * m1;
}
