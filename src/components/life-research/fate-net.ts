// The route 4 fate predictor, run from its exported weights. Mirrors forward() in the repo's
// life/classifier.py, including its neighbourhood order.
import { FATE_NET } from "./train-data";

export const F = FATE_NET;
export const SIZE = F.size;
export const T = F.threshold;
const [W1, b1, W2, b2, W3, b3] = F.p as [number[][], number[], number[][], number[], number[][], number[]];
export const K = b1.length;
// the repo's neighbourhood order: offset o = (i, j) reads the cell at (r - i, c - j)
const OFF: [number, number][] = [];
for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) OFF.push([i, j]);
const at = (r: number, c: number) => ((r + SIZE) % SIZE) * SIZE + ((c + SIZE) % SIZE);

/** life/classifier.py forward(): probability the board is still changing after generation T. */
export function fateProb(b: ArrayLike<number>) {
  const n = SIZE * SIZE;
  const h1 = new Float64Array(n * K);
  for (let r = 0; r < SIZE; r++)
    for (let c = 0; c < SIZE; c++)
      for (let k = 0; k < K; k++) {
        let z = b1[k];
        OFF.forEach(([i, j], o) => { if (b[at(r - i, c - j)]) z += W1[o][k]; });
        h1[(r * SIZE + c) * K + k] = z > 0 ? z : 0;
      }
  const pooled = new Float64Array(K);
  for (let r = 0; r < SIZE; r++)
    for (let c = 0; c < SIZE; c++)
      for (let k = 0; k < K; k++) {
        let z = b2[k];
        OFF.forEach(([i, j], o) => {
          const base = at(r - i, c - j) * K;
          for (let q = 0; q < K; q++) z += h1[base + q] * W2[o * K + q][k];
        });
        if (z > 0) pooled[k] += z / n;
      }
  let logit = b3[0];
  for (let k = 0; k < K; k++) logit += pooled[k] * W3[k][0];
  return 1 / (1 + Math.exp(-logit));
}

