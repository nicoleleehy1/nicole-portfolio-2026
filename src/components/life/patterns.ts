// The patterns in the Game of Life catalogue, as [row, col] offsets from their top-left corner,
// with what is known about each one on an unbounded plane. The figure measures the rest live.

export type Pattern = {
  id: string;
  name: string;
  group: string;
  cells: [number, number][];
  // one line on what it is and why it is worth knowing
  note: string;
  // what is established about it on an infinite grid (LifeWiki), as opposed to what the figure measures
  known: string;
  found?: string;
};

const pulsar = (): [number, number][] => {
  const cells: [number, number][] = [];
  for (const a of [2, 3, 4, 8, 9, 10]) for (const b of [0, 5, 7, 12]) cells.push([b, a], [a, b]);
  return cells;
};

export const PATTERNS: Pattern[] = [
  {
    id: "block",
    name: "block",
    group: "still lifes",
    cells: [[0, 0], [0, 1], [1, 0], [1, 1]],
    note: "four cells, each with exactly three neighbours. nothing is born, nothing dies.",
    known: "the commonest object left behind by a random soup.",
  },
  {
    id: "beehive",
    name: "beehive",
    group: "still lifes",
    cells: [[0, 1], [0, 2], [1, 0], [1, 3], [2, 1], [2, 2]],
    note: "a ring of six. every live cell has two or three neighbours, every empty cell fewer than three.",
    known: "second commonest still life in soup censuses.",
  },
  {
    id: "loaf",
    name: "loaf",
    group: "still lifes",
    cells: [[0, 1], [0, 2], [1, 0], [1, 3], [2, 1], [2, 3], [3, 2]],
    note: "a beehive with a tail. stability does not need symmetry.",
    known: "third commonest still life.",
  },
  {
    id: "boat",
    name: "boat",
    group: "still lifes",
    cells: [[0, 0], [0, 1], [1, 0], [1, 2], [2, 1]],
    note: "five cells, the smallest still life that is not a square or a diamond.",
    known: "often the leftover when a bigger reaction burns out.",
  },
  {
    id: "blinker",
    name: "blinker",
    group: "oscillators",
    cells: [[0, 0], [0, 1], [0, 2]],
    note: "three in a row. the ends starve, the cells above and below the middle are born.",
    known: "the commonest oscillator; period 2.",
  },
  {
    id: "toad",
    name: "toad",
    group: "oscillators",
    cells: [[0, 1], [0, 2], [0, 3], [1, 0], [1, 1], [1, 2]],
    note: "two offset rows that trade their end cells back and forth.",
    known: "period 2, six cells in both phases.",
  },
  {
    id: "beacon",
    name: "beacon",
    group: "oscillators",
    cells: [[0, 0], [0, 1], [1, 0], [1, 1], [2, 2], [2, 3], [3, 2], [3, 3]],
    note: "two blocks touching at a corner. the facing cells starve on one tick and come back on the next.",
    known: "period 2.",
  },
  {
    id: "pulsar",
    name: "pulsar",
    group: "oscillators",
    cells: pulsar(),
    note: "four-fold symmetry, 48 cells, and a phase where it almost disappears.",
    known: "period 3, and the commonest oscillator of that period.",
  },
  {
    id: "pentadecathlon",
    name: "pentadecathlon",
    group: "oscillators",
    cells: [
      [0, 2], [0, 7],
      [1, 0], [1, 1], [1, 3], [1, 4], [1, 5], [1, 6], [1, 8], [1, 9],
      [2, 2], [2, 7],
    ],
    note: "a row of ten cells, left alone, walks through fifteen shapes and comes back.",
    known: "period 15, the longest of the common oscillators.",
    found: "john conway, 1970",
  },
  {
    id: "glider",
    name: "glider",
    group: "spaceships",
    cells: [[0, 1], [1, 2], [2, 0], [2, 1], [2, 2]],
    note: "five cells that return to their own shape one square diagonally away.",
    known: "moves one cell diagonally every four generations: c/4. the carrier of every signal in life's logic gates.",
    found: "richard guy, 1969",
  },
  {
    id: "lwss",
    name: "lightweight spaceship",
    group: "spaceships",
    cells: [[0, 1], [0, 2], [0, 3], [0, 4], [1, 0], [1, 4], [2, 4], [3, 0], [3, 3]],
    note: "nine cells travelling in a straight line instead of diagonally.",
    known: "two cells sideways every four generations: c/2, the fastest anything can move in life.",
    found: "john conway, 1970",
  },
  {
    id: "r-pentomino",
    name: "r-pentomino",
    group: "long-running starts",
    cells: [[0, 1], [0, 2], [1, 0], [1, 1], [2, 1]],
    note: "five cells. nothing about them says this should take a thousand generations to finish.",
    known: "it settles at generation 1,103 with 116 cells, six of them gliders on their way out.",
  },
  {
    id: "diehard",
    name: "diehard",
    group: "long-running starts",
    cells: [[0, 6], [1, 0], [1, 1], [2, 1], [2, 5], [2, 6], [2, 7]],
    note: "seven cells that vanish completely, but take their time about it.",
    known: "dies out at generation 130. no pattern of seven or fewer cells lasts longer before vanishing.",
  },
  {
    id: "acorn",
    name: "acorn",
    group: "long-running starts",
    cells: [[0, 1], [1, 3], [2, 0], [2, 1], [2, 4], [2, 5], [2, 6]],
    note: "seven cells, scattered. the slowest burn of any starter this small.",
    known: "it runs for 5,206 generations and ends with 633 cells and thirteen gliders.",
    found: "charles corderman",
  },
  {
    id: "gosper-gun",
    name: "gosper glider gun",
    group: "guns",
    cells: [
      [4, 0], [4, 1], [5, 0], [5, 1],
      [4, 10], [5, 10], [6, 10], [3, 11], [7, 11], [2, 12], [8, 12], [2, 13], [8, 13],
      [5, 14], [3, 15], [7, 15], [4, 16], [5, 16], [6, 16], [5, 17],
      [2, 20], [3, 20], [4, 20], [2, 21], [3, 21], [4, 21], [1, 22], [5, 22],
      [0, 24], [1, 24], [5, 24], [6, 24],
      [2, 34], [3, 34], [2, 35], [3, 35],
    ],
    note: "two oscillators firing at each other, with a glider leaving the collision every thirty generations.",
    known: "the first pattern shown to grow forever, which answered conway's question and won his $50 prize.",
    found: "bill gosper, 1970",
  },
];

export const GROUPS = ["still lifes", "oscillators", "spaceships", "long-running starts", "guns"];

// ── the rules, and what they do to a pattern ────────────────────────────────
export function stepGrid(cells: Uint8Array, size: number) {
  const next = new Uint8Array(cells.length);
  for (let r = 0; r < size; r++) {
    for (let c = 0; c < size; c++) {
      let n = 0;
      for (let dr = -1; dr <= 1; dr++) {
        for (let dc = -1; dc <= 1; dc++) {
          if (dr || dc) n += cells[((r + dr + size) % size) * size + ((c + dc + size) % size)];
        }
      }
      const alive = cells[r * size + c];
      next[r * size + c] = n === 3 || (alive && n === 2) ? 1 : 0;
    }
  }
  return next;
}

export function seedGrid(pattern: Pattern, size: number) {
  const h = Math.max(...pattern.cells.map(p => p[0])) + 1;
  const w = Math.max(...pattern.cells.map(p => p[1])) + 1;
  const top = Math.floor((size - h) / 2);
  const left = Math.floor((size - w) / 2);
  const cells = new Uint8Array(size * size);
  for (const [r, c] of pattern.cells) cells[(top + r) * size + (left + c)] = 1;
  return cells;
}

// The shape of a pattern with its position taken out, so a spaceship looks the same wherever it is.
function signature(cells: Uint8Array, size: number) {
  const live: number[] = [];
  let minR = size, minC = size;
  for (let i = 0; i < cells.length; i++) {
    if (!cells[i]) continue;
    live.push(i);
    const r = Math.floor(i / size), c = i % size;
    if (r < minR) minR = r;
    if (c < minC) minC = c;
  }
  if (!live.length) return { key: "empty", minR: 0, minC: 0, pop: 0 };
  const key = live.map(i => `${Math.floor(i / size) - minR},${(i % size) - minC}`).join(" ");
  return { key, minR, minC, pop: live.length };
}

export type Measured = {
  // generations between one shape and the same shape again, if it comes back within the cap
  period?: number;
  // how far it moved in that time
  dr: number;
  dc: number;
  // the generation where it first repeated, so still lifes and oscillators report where they settled
  settledAt?: number;
  population: number[];
  died?: number;
  capped: boolean;
};

// Runs the pattern and watches for the first shape it has already been in. On a wrapping grid that is
// all it takes to know whether something is still, oscillating, travelling, or still working.
export function measure(pattern: Pattern, size: number, cap: number): Measured {
  let cells = seedGrid(pattern, size);
  const seen = new Map<string, { gen: number; minR: number; minC: number }>();
  const population: number[] = [];
  for (let gen = 0; gen <= cap; gen++) {
    const sig = signature(cells, size);
    population.push(sig.pop);
    if (sig.pop === 0) return { dr: 0, dc: 0, population, died: gen, capped: false };
    const before = seen.get(sig.key);
    if (before) {
      const wrap = (d: number) => (d > size / 2 ? d - size : d < -size / 2 ? d + size : d);
      return {
        period: gen - before.gen,
        dr: wrap(sig.minR - before.minR),
        dc: wrap(sig.minC - before.minC),
        settledAt: before.gen,
        population,
        capped: false,
      };
    }
    seen.set(sig.key, { gen, minR: sig.minR, minC: sig.minC });
    cells = stepGrid(cells, size);
  }
  return { dr: 0, dc: 0, population, capped: true };
}


// Population over the first `gens` generations, for the sparkline under a run.
export function popSeries(pattern: Pattern, size: number, gens: number) {
  let cells = seedGrid(pattern, size);
  const out: number[] = [];
  for (let g = 0; g < gens; g++) {
    let live = 0;
    for (const v of cells) live += v;
    out.push(live);
    if (!live) break;
    cells = stepGrid(cells, size);
  }
  return out;
}
