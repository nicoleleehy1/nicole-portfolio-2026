// The arithmetic behind the life research figures: the trained networks' forward pass, Life itself
// on a wrapping board, and the measurements the experiments made. Everything here mirrors the
// numpy code in the neural-network-gameoflife repo, so a figure can recompute a number live
// instead of only quoting it.

export type Weights = readonly (readonly (readonly number[] | number)[] | readonly number[])[];
export type Net = { W1: number[][]; b1: number[]; W2: number[][]; b2: number[]; W3: number[][]; b3: number };

export function toNet(w: Weights): Net {
  const [W1, b1, W2, b2, W3, b3] = w as unknown as [number[][], number[], number[][], number[], number[][], number[]];
  return { W1: W1.map(r => [...r]), b1: [...b1], W2: W2.map(r => [...r]), b2: [...b2], W3: W3.map(r => [...r]), b3: b3[0] };
}

export const relu = (z: number) => (z > 0 ? z : 0);

/** One neighbourhood (9 values, row by row, centre at index 4) through the network. */
export function forward(net: Net, x: ArrayLike<number>) {
  const k1 = net.b1.length, k2 = net.b2.length;
  const z1 = new Array<number>(k1), h1 = new Array<number>(k1);
  for (let j = 0; j < k1; j++) {
    let z = net.b1[j];
    for (let i = 0; i < 9; i++) if (x[i]) z += net.W1[i][j];
    z1[j] = z;
    h1[j] = relu(z);
  }
  const h2 = new Array<number>(k2);
  let logit = net.b3;
  for (let j = 0; j < k2; j++) {
    let z = net.b2[j];
    for (let i = 0; i < k1; i++) z += h1[i] * net.W2[i][j];
    h2[j] = relu(z);
    logit += h2[j] * net.W3[j][0];
  }
  return { z1, h1, h2, logit };
}

/** The 512 neighbourhoods, each with its centre and live-neighbour count. */
export const ALL512 = Array.from({ length: 512 }, (_, k) => {
  const x = Array.from({ length: 9 }, (_, i) => (k >> (8 - i)) & 1);
  const c = x[4];
  const n = x.reduce((a, b) => a + b, 0) - c;
  return { k, x, c, n };
});

export type Rule = { born: number[]; survive: number[] };
export const LIFE: Rule = { born: [3], survive: [2, 3] };
export const HIGHLIFE: Rule = { born: [3, 6], survive: [2, 3] };
export function parseRule(name: string): Rule {
  const m = /^B(\d*)\/S(\d*)$/.exec(name);
  if (!m) throw new Error(name);
  return { born: [...m[1]].map(Number), survive: [...m[2]].map(Number) };
}
export const ruleSays = (r: Rule, c: number, n: number) => (c ? r.survive.includes(n) : r.born.includes(n));

/** How many of the 512 a network gets right under a rule. */
export function score512(net: Net, rule: Rule = LIFE) {
  let right = 0;
  for (const q of ALL512) if (forward(net, q.x).logit > 0 === ruleSays(rule, q.c, q.n)) right++;
  return right;
}

/**
 * Layout spread of every first-layer unit: the widest range of its input inside any (centre, count)
 * group, over the range of the group means. 0 means the unit is a pure function of the count.
 */
export function layoutSpread(net: Net) {
  const k1 = net.b1.length;
  const out: number[] = [];
  for (let j = 0; j < k1; j++) {
    const lo = new Array(18).fill(Infinity), hi = new Array(18).fill(-Infinity), sum = new Array(18).fill(0), cnt = new Array(18).fill(0);
    for (const q of ALL512) {
      const g = q.c * 9 + q.n;
      const z = forward(net, q.x).z1[j];
      lo[g] = Math.min(lo[g], z); hi[g] = Math.max(hi[g], z); sum[g] += z; cnt[g]++;
    }
    const within = Math.max(...hi.map((h, g) => h - lo[g]));
    const means = sum.map((s, g) => s / cnt[g]);
    const between = Math.max(...means) - Math.min(...means);
    out.push(between > 0 ? within / between : 0);
  }
  return out;
}

// ── Life on a wrapping board ───────────────────────────────────────────────

export function lifeStep(b: Uint8Array, size: number, rule: Rule = LIFE) {
  const out = new Uint8Array(b.length);
  for (let r = 0; r < size; r++)
    for (let c = 0; c < size; c++) {
      let n = 0;
      for (let dr = -1; dr <= 1; dr++)
        for (let dc = -1; dc <= 1; dc++) {
          if (!dr && !dc) continue;
          n += b[((r + dr + size) % size) * size + ((c + dc + size) % size)];
        }
      out[r * size + c] = ruleSays(rule, b[r * size + c], n) ? 1 : 0;
    }
  return out;
}

/** The network's version of a step, with each first-layer unit's activation per cell kept for drawing. */
export function netStep(net: Net, b: Uint8Array, size: number) {
  const out = new Uint8Array(b.length);
  const k1 = net.b1.length;
  const h1 = Array.from({ length: k1 }, () => new Float32Array(b.length));
  const x = new Uint8Array(9);
  for (let r = 0; r < size; r++)
    for (let c = 0; c < size; c++) {
      let i = 0;
      for (let dr = -1; dr <= 1; dr++)
        for (let dc = -1; dc <= 1; dc++) x[i++] = b[((r + dr + size) % size) * size + ((c + dc + size) % size)];
      const f = forward(net, x);
      out[r * size + c] = f.logit > 0 ? 1 : 0;
      for (let j = 0; j < k1; j++) h1[j][r * size + c] = f.h1[j];
    }
  return { next: out, h1 };
}

/** The repo's named_board: a pattern dropped near the middle of an empty board. */
export function placed(cells: readonly (readonly number[])[], size: number) {
  const b = new Uint8Array(size * size);
  for (const [r, c] of cells) b[(r + size / 2 - 2) * size + (c + size / 2 - 3)] = 1;
  return b;
}

const same = (a: Uint8Array, b: Uint8Array) => a.every((v, i) => v === b[i]);

/**
 * The repo's settle(): run until the board equals itself 1 to 4 generations back. Returns the
 * generation it settled at (the lifespan), or the cap if it never did, plus every frame.
 */
export function settle(start: Uint8Array, size: number, cap = 300) {
  const frames = [start];
  let cur = start;
  for (let g = 1; g <= cap; g++) {
    cur = lifeStep(cur, size);
    for (let p = 1; p <= 4; p++) {
      if (g - p < 0) continue;
      if (same(cur, frames[g - p])) return { lifespan: g - p, frames: [...frames, cur], capped: false };
    }
    frames.push(cur);
  }
  return { lifespan: cap, frames, capped: true };
}

// ── disguising a network ───────────────────────────────────────────────────

export function rng(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * The repo's disguise(): relu(a z) = a relu(z) for a > 0, so scale each hidden unit's incoming
 * weights by a random a in [0.2, 5] and its outgoing weights by 1/a, then shuffle the units. Same
 * function, different numbers. Returns the disguised net and where each original unit went.
 */
export function disguise(net: Net, seed: number) {
  const r = rng(seed);
  const k1 = net.b1.length, k2 = net.b2.length;
  const draw = () => Math.exp(Math.log(0.2) + r() * (Math.log(5) - Math.log(0.2)));
  const a = Array.from({ length: k1 }, draw), c = Array.from({ length: k2 }, draw);
  const perm = (k: number) => {
    const p = Array.from({ length: k }, (_, i) => i);
    for (let i = k - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [p[i], p[j]] = [p[j], p[i]]; }
    return p;
  };
  const p1 = perm(k1), p2 = perm(k2);
  const W1 = net.W1.map(row => p1.map(j => row[j] * a[j]));
  const b1 = p1.map(j => net.b1[j] * a[j]);
  const W2 = p1.map(i => p2.map(j => (net.W2[i][j] / a[i]) * c[j]));
  const b2 = p2.map(j => net.b2[j] * c[j]);
  const W3 = p2.map(j => [net.W3[j][0] / c[j]]);
  return { net: { W1, b1, W2, b2, W3, b3: net.b3 }, p1, a };
}

export const round3 = (net: Net): Net => {
  const q = (v: number) => Math.round(v * 1000) / 1000;
  return { W1: net.W1.map(r => r.map(q)), b1: net.b1.map(q), W2: net.W2.map(r => r.map(q)), b2: net.b2.map(q), W3: net.W3.map(r => r.map(q)), b3: q(net.b3) };
};

/** Coordinates for markup, rounded so the server and the browser print the same string. */
export const r2 = (v: number) => Math.round(v * 100) / 100;

// ── the count-only fit ─────────────────────────────────────────────────────

function solve3(A: number[][], y: number[]) {
  // Gaussian elimination on a 3x3 system, small enough to write out
  const M = A.map((r, i) => [...r, y[i]]);
  for (let i = 0; i < 3; i++) {
    let p = i;
    for (let r = i + 1; r < 3; r++) if (Math.abs(M[r][i]) > Math.abs(M[p][i])) p = r;
    [M[i], M[p]] = [M[p], M[i]];
    for (let r = 0; r < 3; r++) {
      if (r === i) continue;
      const f = M[r][i] / M[i][i];
      for (let c = i; c < 4; c++) M[r][c] -= f * M[i][c];
    }
  }
  return M.map((r, i) => r[3] / r[i]);
}

/**
 * Each first-layer unit's input as its least-squares fit alpha*n + beta*c + gamma over the 512
 * neighbourhoods: the best a unit can do if the layout of the neighbours cannot matter.
 * Returns the fitted inputs per neighbourhood and per unit, and the coefficients.
 */
export function countFit(net: Net) {
  const k1 = net.b1.length;
  const Z = ALL512.map(q => forward(net, q.x).z1);
  const coef: number[][] = [];
  for (let j = 0; j < k1; j++) {
    const A = [[0, 0, 0], [0, 0, 0], [0, 0, 0]], y = [0, 0, 0];
    for (const q of ALL512) {
      const f = [q.n, q.c, 1];
      for (let a = 0; a < 3; a++) {
        y[a] += f[a] * Z[q.k][j];
        for (let b = 0; b < 3; b++) A[a][b] += f[a] * f[b];
      }
    }
    coef.push(solve3(A, y));
  }
  const fit = ALL512.map(q => coef.map(([al, be, ga]) => al * q.n + be * q.c + ga));
  return { Z, fit, coef };
}

/** The rest of the network run on given first-layer inputs. */
export function headFrom(net: Net, z1: number[]) {
  let logit = net.b3;
  for (let j = 0; j < net.b2.length; j++) {
    let z = net.b2[j];
    for (let i = 0; i < z1.length; i++) z += relu(z1[i]) * net.W2[i][j];
    logit += relu(z) * net.W3[j][0];
  }
  return logit;
}
