import { EigenvalueDecomposition, Matrix } from "ml-matrix";

// Vibration modes of a thin square plate with four free edges, the plate Chladni bowed.
// Ritz method: the deflection is a sum of products of Legendre polynomials, and the
// stationary points of the energy ratio are the eigenvectors of one symmetric matrix.
const NU = 0.3; // Poisson's ratio
const N = 11; // polynomials per direction

/** Orthonormal Legendre polynomials and their first two derivatives at x. */
function basis(x: number) {
  const p = [1, x];
  const d = [0, 1];
  const e = [0, 0];
  for (let n = 1; n < N; n++) {
    p[n + 1] = ((2 * n + 1) * x * p[n] - n * p[n - 1]) / (n + 1);
    d[n + 1] = d[n - 1] + (2 * n + 1) * p[n];
    e[n + 1] = e[n - 1] + (2 * n + 1) * d[n];
  }
  const s = (n: number) => Math.sqrt((2 * n + 1) / 2);
  return [p, d, e].map((v) => v.slice(0, N).map((q, n) => q * s(n)));
}

/** Gauss-Legendre points and weights, exact for every product below. */
function gauss(m: number) {
  return Array.from({ length: m }, (_, k) => {
    let x = Math.cos((Math.PI * (k + 0.75)) / (m + 0.5));
    let dp = 1;
    for (let it = 0; it < 40; it++) {
      let a = 1;
      let b = x;
      for (let n = 1; n < m; n++) [a, b] = [b, ((2 * n + 1) * x * b - n * a) / (n + 1)];
      dp = (m * (x * b - a)) / (x * x - 1);
      const step = b / dp;
      x -= step;
      if (Math.abs(step) < 1e-14) break;
    }
    return [x, 2 / ((1 - x * x) * dp * dp)] as const;
  });
}

export type Mode = { /** omega a^2 sqrt(rho h / D) */ omega: number; shape: Float32Array };

/** The first `count` single modes on a grid of size by size points, each scaled to 1. */
export function plateModes(size: number, count: number): Mode[] {
  const zero = () => Array.from({ length: N }, () => new Float64Array(N));
  const A = zero(); // integral of f'' g''
  const B = zero(); // integral of f' g'
  const C = zero(); // integral of f g''
  for (const [x, w] of gauss(N + 1)) {
    const [p, d, e] = basis(x);
    for (let i = 0; i < N; i++) {
      for (let k = 0; k < N; k++) {
        A[i][k] += w * e[i] * e[k];
        B[i][k] += w * d[i] * d[k];
        C[i][k] += w * p[i] * e[k];
      }
    }
  }
  const at = Array.from({ length: size }, (_, k) => basis((2 * k) / (size - 1) - 1)[0]);
  const found: { omega: number; parity: number; c: Float64Array }[] = [];
  // Modes that are even or odd in both directions do not mix, so each family is a small
  // matrix of its own. The mixed families come in pairs with one frequency, where any blend
  // of the two is a mode again. Only modes with a shape of their own are kept.
  for (const parity of [0, 1]) {
    const n = Math.floor((N + 1 - parity) / 2);
    const id = (k: number) => k * 2 + parity;
    const K = Matrix.zeros(n * n, n * n);
    for (let a = 0; a < n * n; a++) {
      const [i, j] = [id(Math.floor(a / n)), id(a % n)];
      for (let b = 0; b < n * n; b++) {
        const [k, l] = [id(Math.floor(b / n)), id(b % n)];
        K.set(
          a, b,
          (j === l ? A[i][k] : 0) + (i === k ? A[j][l] : 0) + NU * (C[k][i] * C[j][l] + C[i][k] * C[l][j]) + 2 * (1 - NU) * B[i][k] * B[j][l],
        );
      }
    }
    const { realEigenvalues, eigenvectorMatrix } = new EigenvalueDecomposition(K, { assumeSymmetric: true });
    realEigenvalues.forEach((v, col) => {
      // An eigenvalue of zero moves the plate as a rigid body
      if (v > 1e-3) found.push({ omega: Math.sqrt(v) * 4, parity, c: Float64Array.from({ length: n * n }, (_, r) => eigenvectorMatrix.get(r, col)) });
    });
  }
  return found
    .sort((a, b) => a.omega - b.omega)
    .slice(0, count)
    .map(({ omega, parity, c }) => {
      const n = Math.sqrt(c.length);
      const shape = new Float32Array(size * size);
      let top = 0;
      for (let y = 0; y < size; y++) {
        const row = Array.from({ length: n }, (_, i) => {
          let u = 0;
          for (let j = 0; j < n; j++) u += c[i * n + j] * at[y][j * 2 + parity];
          return u;
        });
        for (let x = 0; x < size; x++) {
          let u = 0;
          for (let i = 0; i < n; i++) u += row[i] * at[x][i * 2 + parity];
          shape[y * size + x] = u;
          top = Math.max(top, Math.abs(u));
        }
      }
      for (let k = 0; k < shape.length; k++) shape[k] /= top;
      return { omega, shape };
    });
}
