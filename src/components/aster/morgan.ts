// A small, real Morgan (ECFP-style) fingerprint, run in the browser so the figure can show each
// hashed substructure as it is produced. Molecules are hand-laid-out heavy-atom graphs.

export type Atom = { el: string; x: number; y: number; arom: boolean };
export type Bond = { a: number; b: number; order: number; arom: boolean };
export type Molecule = { name: string; atoms: Atom[]; bonds: Bond[] };

const VALENCE: Record<string, number> = { C: 4, N: 3, O: 2, S: 2, F: 1, Cl: 1 };

// ── builder ─────────────────────────────────────────────────────────────────
class Build {
  atoms: Atom[] = [];
  bonds: Bond[] = [];
  ring(n: number, cx: number, cy: number, rot = 0) {
    const first = this.atoms.length;
    for (let i = 0; i < n; i++) {
      const a = ((rot + i * (360 / n)) * Math.PI) / 180;
      this.atoms.push({ el: "C", x: cx + Math.cos(a), y: cy + Math.sin(a), arom: true });
    }
    for (let i = 0; i < n; i++) {
      this.bonds.push({ a: first + i, b: first + ((i + 1) % n), order: i % 2 ? 1 : 2, arom: true });
    }
    return first;
  }
  // adds `el` one bond length from atom `from`, in the given absolute direction (degrees)
  add(from: number, el: string, deg: number, order = 1) {
    const a = (deg * Math.PI) / 180;
    const p = this.atoms[from];
    this.atoms.push({ el, x: p.x + Math.cos(a), y: p.y + Math.sin(a), arom: false });
    const i = this.atoms.length - 1;
    this.bonds.push({ a: from, b: i, order, arom: false });
    return i;
  }
}

function phenol(): Molecule {
  const b = new Build();
  b.ring(6, 0, 0, -90);
  b.add(0, "O", -90);
  return { name: "phenol", atoms: b.atoms, bonds: b.bonds };
}

function paracetamol(): Molecule {
  const b = new Build();
  b.ring(6, 0, 0, -90);
  b.add(0, "O", -90);              // 6: para hydroxyl
  const n = b.add(3, "N", 90);     // 7: amide nitrogen
  const c = b.add(n, "C", 30);     // 8: carbonyl carbon
  b.add(c, "O", -30, 2);           // 9: carbonyl oxygen
  b.add(c, "C", 90);               // 10: methyl
  return { name: "paracetamol", atoms: b.atoms, bonds: b.bonds };
}

function aspirin(): Molecule {
  const b = new Build();
  b.ring(6, 0, 0, -90);
  const c = b.add(0, "C", -90);    // 6: carboxyl carbon
  b.add(c, "O", -150, 2);          // 7: carbonyl oxygen
  b.add(c, "O", -30);              // 8: hydroxyl oxygen
  const o = b.add(1, "O", -30);    // 9: ester oxygen
  const c2 = b.add(o, "C", 30);    // 10: ester carbonyl
  b.add(c2, "O", 90, 2);           // 11
  b.add(c2, "C", -30);             // 12: methyl
  return { name: "aspirin", atoms: b.atoms, bonds: b.bonds };
}

export const MOLECULES: Molecule[] = [phenol(), paracetamol(), aspirin()];

// ── hashing ─────────────────────────────────────────────────────────────────
// A 32-bit mix. RDKit uses its own hash; any good one gives the same behaviour: identical
// environments collapse to one identifier, different ones almost never collide before folding.
function mix(h: number, v: number) {
  h = (h ^ v) >>> 0;
  h = Math.imul(h, 0x85ebca6b) >>> 0;
  h = (h ^ (h >>> 13)) >>> 0;
  h = Math.imul(h, 0xc2b2ae35) >>> 0;
  return (h ^ (h >>> 16)) >>> 0;
}

export type Env = {
  atom: number;
  radius: number;
  id: number;        // the 32-bit identifier of this circular substructure
  bit: number;       // where it lands after folding
  members: number[]; // atoms inside the environment
  label: string;
};

export function neighbours(m: Molecule) {
  const nb: { to: number; order: number }[][] = m.atoms.map(() => []);
  for (const b of m.bonds) {
    nb[b.a].push({ to: b.b, order: b.arom ? 1.5 : b.order });
    nb[b.b].push({ to: b.a, order: b.arom ? 1.5 : b.order });
  }
  return nb;
}

// atoms within `r` bonds of `a`
export function ball(m: Molecule, nb: ReturnType<typeof neighbours>, a: number, r: number) {
  const seen = new Set([a]);
  let frontier = [a];
  for (let step = 0; step < r; step++) {
    const next: number[] = [];
    for (const i of frontier) for (const { to } of nb[i]) if (!seen.has(to)) { seen.add(to); next.push(to); }
    frontier = next;
  }
  return [...seen];
}

// The Morgan loop: start from an atom invariant, then each round fold in the sorted
// (bond order, neighbour identifier) pairs, so the identifier after r rounds stands for
// everything within r bonds of that atom.
export function fingerprint(m: Molecule, radius: number, nBits: number): Env[] {
  const nb = neighbours(m);
  let ids = m.atoms.map((a, i) => {
    const heavy = nb[i].length;
    const used = nb[i].reduce((s, n) => s + n.order, 0);
    const nH = Math.max(0, Math.round((VALENCE[a.el] ?? 4) - used));
    let h = 0x9e3779b9;
    for (const v of [a.el.charCodeAt(0) * 31 + (a.el.charCodeAt(1) || 0), heavy, nH, a.arom ? 1 : 0]) h = mix(h, v);
    return h >>> 0;
  });

  const out: Env[] = [];
  const seenId = new Set<number>();
  const emit = (atom: number, r: number, id: number) => {
    if (seenId.has(id)) return;         // the same substructure found twice sets the same bit once
    seenId.add(id);
    out.push({
      atom,
      radius: r,
      id,
      bit: id % nBits,
      members: ball(m, nb, atom, r),
      label: `${m.atoms[atom].el}${atom + 1}`,
    });
  };

  for (let i = 0; i < m.atoms.length; i++) emit(i, 0, ids[i]);
  for (let r = 1; r <= radius; r++) {
    const next = ids.map((self, i) => {
      const parts = nb[i]
        .map(n => [Math.round(n.order * 2), ids[n.to]] as const)
        .sort((a, b) => a[0] - b[0] || a[1] - b[1]);
      let h = mix(self, r);
      for (const [o, id] of parts) h = mix(mix(h, o), id);
      return h >>> 0;
    });
    ids = next;
    for (let i = 0; i < m.atoms.length; i++) emit(i, r, ids[i]);
  }
  return out;
}
