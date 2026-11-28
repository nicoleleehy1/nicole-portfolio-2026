// Small deterministic simulations that run in the reader's browser, shared by the Aster figures.
// Everything here is the real arithmetic (a ridge solve, a hashed-substructure fingerprint, a replayed
// selection loop) on toy data, so a figure shows the mechanism rather than a picture of it.

// Coordinates are rounded before they reach the markup: arithmetic can differ in its last bits
// between the server's JavaScript engine and the browser's, which React would see as a mismatch.
export const r2 = (v: number) => Math.round(v * 100) / 100;

// ── random numbers ──────────────────────────────────────────────────────────
// mulberry32: a tiny seeded generator, so every reader sees the same figure.
export function rng(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Fisher–Yates, so a shuffle depends only on the seed. (Sorting with a random comparator gives
// different answers in different JavaScript engines, which makes the server and the browser disagree.)
export function shuffle<T>(items: T[], r: () => number): T[] {
  const a = [...items];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(r() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

// Box–Muller, for label noise.
export function gauss(r: () => number) {
  const u = Math.max(1e-9, r());
  return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * r());
}

// ── ridge regression ────────────────────────────────────────────────────────
// Solves (XᵀX + alpha·I) w = Xᵀy by Gaussian elimination with partial pivoting.
// Features are centred first, and the mean label becomes the intercept, which is what
// standardized ridge does: the penalty should not pull the intercept toward zero.
export type Ridge = { w: Float64Array; b: number; mean: Float64Array };

export function fitRidge(X: Float64Array[], y: Float64Array | number[], alpha: number): Ridge {
  const n = X.length;
  const p = n ? X[0].length : 0;
  const mean = new Float64Array(p);
  for (const row of X) for (let j = 0; j < p; j++) mean[j] += row[j] / n;
  let ybar = 0;
  for (let i = 0; i < n; i++) ybar += y[i] / n;

  // normal equations
  const A = Array.from({ length: p }, () => new Float64Array(p + 1));
  for (let i = 0; i < n; i++) {
    const row = X[i];
    const dy = y[i] - ybar;
    for (let j = 0; j < p; j++) {
      const dj = row[j] - mean[j];
      if (dj === 0) continue;
      for (let k = j; k < p; k++) A[j][k] += dj * (row[k] - mean[k]);
      A[j][p] += dj * dy;
    }
  }
  for (let j = 0; j < p; j++) {
    for (let k = 0; k < j; k++) A[j][k] = A[k][j];
    A[j][j] += alpha;
  }

  // Gaussian elimination
  for (let c = 0; c < p; c++) {
    let piv = c;
    for (let r2 = c + 1; r2 < p; r2++) if (Math.abs(A[r2][c]) > Math.abs(A[piv][c])) piv = r2;
    if (piv !== c) { const t = A[c]; A[c] = A[piv]; A[piv] = t; }
    const d = A[c][c] || 1e-12;
    for (let k = c; k <= p; k++) A[c][k] /= d;
    for (let r2 = 0; r2 < p; r2++) {
      if (r2 === c) continue;
      const f = A[r2][c];
      if (f === 0) continue;
      for (let k = c; k <= p; k++) A[r2][k] -= f * A[c][k];
    }
  }
  const w = new Float64Array(p);
  for (let j = 0; j < p; j++) w[j] = A[j][p];
  return { w, b: ybar, mean };
}

export function predict(m: Ridge, x: Float64Array) {
  let s = m.b;
  for (let j = 0; j < x.length; j++) s += m.w[j] * (x[j] - m.mean[j]);
  return s;
}

export const mae = (a: number[], b: number[]) =>
  a.reduce((s, v, i) => s + Math.abs(v - b[i]), 0) / Math.max(1, a.length);

// ── a toy campaign ──────────────────────────────────────────────────────────
// Compounds are sparse binary feature vectors, like folded fingerprint bits. Activity is a
// linear function of a handful of those bits plus measurement noise, which is exactly the
// assumption ridge makes, so the figures isolate the data regime rather than model mismatch.
export type Compound = { x: Float64Array; y: number; scaffold: number };

export function makePool(opts: {
  seed: number;
  n: number;
  p: number;
  active: number;       // how many bits carry signal
  density: number;      // chance a bit is on
  noise: number;        // label noise, in log units
  amp?: number;         // how much activity a single signal bit carries, in log units
  scaffolds?: number;
}): { pool: Compound[]; w: Float64Array } {
  const { seed, n, p, active, density, noise, scaffolds = 4, amp = 1.6 } = opts;
  const r = rng(seed);
  const w = new Float64Array(p);
  for (let j = 0; j < active; j++) w[Math.floor(r() * p)] = (r() * 2 - 1) * amp;
  // each scaffold family switches on its own block of bits, so chemistry clusters
  const blocks = Array.from({ length: scaffolds }, () =>
    Array.from({ length: Math.round(p * 0.12) }, () => Math.floor(r() * p)),
  );
  const pool: Compound[] = [];
  for (let i = 0; i < n; i++) {
    const scaffold = Math.floor(r() * scaffolds);
    const x = new Float64Array(p);
    for (const j of blocks[scaffold]) if (r() < 0.6) x[j] = 1;
    for (let j = 0; j < p; j++) if (r() < density) x[j] = 1;
    let y = 6.2;
    for (let j = 0; j < p; j++) if (x[j]) y += w[j];
    y += gauss(r) * noise;
    pool.push({ x, y, scaffold });
  }
  return { pool, w };
}

// The pool's top decile, by true activity: the compounds a campaign is trying to find.
export function topDecile(pool: Compound[]) {
  const sorted = [...pool].map(c => c.y).sort((a, b) => b - a);
  const cut = sorted[Math.max(0, Math.floor(sorted.length * 0.1) - 1)];
  return new Set(pool.filter(c => c.y >= cut).map(c => pool.indexOf(c)));
}

// ── the selection loop ──────────────────────────────────────────────────────
export type Policy = "greedy" | "random" | "explore" | "diverse";

export type Round = { picks: number[]; hits: number };

// Replays one campaign: fit on what is measured, score the pool, take the top 8, reveal them, repeat.
export function replay(opts: {
  pool: Compound[];
  hitSet: Set<number>;
  start: number[];      // indices of the compounds measured before round 1
  policy: Policy;
  rounds: number;
  batch: number;
  alpha: number;
  seed: number;
  extraX?: Float64Array[];  // external evidence rows appended to every fit
  extraY?: number[];
}): { rounds: Round[]; total: number; scores: number[][] } {
  const { pool, hitSet, start, policy, rounds, batch, alpha, seed, extraX = [], extraY = [] } = opts;
  const r = rng(seed);
  const labelled = [...start];
  const open = new Set(pool.map((_, i) => i).filter(i => !labelled.includes(i)));
  const out: Round[] = [];
  const allScores: number[][] = [];
  let total = 0;

  for (let round = 0; round < rounds; round++) {
    const X = [...labelled.map(i => pool[i].x), ...extraX];
    const y = [...labelled.map(i => pool[i].y), ...extraY];
    const model = fitRidge(X, y, alpha);
    const ids = [...open];
    const scores = ids.map(i => predict(model, pool[i].x));

    let rank: number[];
    if (policy === "random") {
      rank = shuffle(ids.map((_, k) => k), r);
    } else if (policy === "explore") {
      // bootstrap spread as uncertainty, added to the prediction (an upper confidence bound)
      const boots: Ridge[] = [];
      for (let b = 0; b < 8; b++) {
        const idx = X.map(() => Math.floor(r() * X.length));
        boots.push(fitRidge(idx.map(k => X[k]), idx.map(k => y[k]), alpha));
      }
      const ucb = ids.map((i, k) => {
        const ps = boots.map(m => predict(m, pool[i].x));
        const m = ps.reduce((s, v) => s + v, 0) / ps.length;
        const sd = Math.sqrt(ps.reduce((s, v) => s + (v - m) ** 2, 0) / ps.length);
        return scores[k] + 0.5 * sd;
      });
      rank = ids.map((_, k) => k).sort((a, b) => ucb[b] - ucb[a]);
    } else {
      rank = ids.map((_, k) => k).sort((a, b) => scores[b] - scores[a]);
    }

    const picks: number[] = [];
    for (const k of rank) {
      if (picks.length >= batch) break;
      if (policy === "diverse") {
        // skip a candidate that is too close to one already in the batch (Tanimoto on the bits)
        const tooClose = picks.some(pi => tanimoto(pool[pi].x, pool[ids[k]].x) > 0.7);
        if (tooClose) continue;
      }
      picks.push(ids[k]);
    }
    for (const i of picks) { open.delete(i); labelled.push(i); }
    const hits = picks.filter(i => hitSet.has(i)).length;
    total += hits;
    out.push({ picks, hits });
    allScores.push(ids.map((i, k) => (hitSet.has(i) ? scores[k] : scores[k])));
  }
  return { rounds: out, total, scores: allScores };
}

export function tanimoto(a: Float64Array, b: Float64Array) {
  let both = 0, either = 0;
  for (let i = 0; i < a.length; i++) {
    const x = a[i] > 0, y = b[i] > 0;
    if (x && y) both++;
    if (x || y) either++;
  }
  return either ? both / either : 0;
}
