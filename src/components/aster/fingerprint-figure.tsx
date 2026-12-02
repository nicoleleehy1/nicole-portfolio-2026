"use client";

import { useEffect, useMemo, useState } from "react";
import { Btn, Figure, Pane, Readout, Seg, figStyles as s } from "@/components/figure/figure";
import { useTween } from "@/components/figure/motion";
import { MOLECULES, ball, fingerprint, neighbours, type Molecule } from "./morgan";

const COLS = 64;
const CELL = 8;

function MolView({ mol, members, centre, radius, live }: {
  mol: Molecule;
  members: number[];
  centre: number | null;
  radius: number;
  // while the walk is running the halo pulses, so the eye follows the atom being hashed
  live?: boolean;
}) {
  const pad = 0.9;
  const xs = mol.atoms.map(a => a.x);
  const ys = mol.atoms.map(a => a.y);
  const minX = Math.min(...xs) - pad;
  const minY = Math.min(...ys) - pad;
  const w = Math.max(...xs) + pad - minX;
  const h = Math.max(...ys) + pad - minY;
  const inEnv = new Set(members);

  return (
    <svg className={s.mol} viewBox={`${minX} ${minY} ${w} ${h}`} role="img" aria-label={`${mol.name} skeleton`}>
      {centre !== null && (
        <circle
          className={`${s.molHalo}${live ? ` ${s.breathe}` : ""}`}
          cx={mol.atoms[centre].x}
          cy={mol.atoms[centre].y}
          r={0.55 + radius}
        />
      )}
      {mol.bonds.map((b, i) => {
        const a1 = mol.atoms[b.a];
        const a2 = mol.atoms[b.b];
        const on = inEnv.has(b.a) && inEnv.has(b.b);
        const dx = a2.x - a1.x, dy = a2.y - a1.y;
        const len = Math.hypot(dx, dy) || 1;
        const ox = (-dy / len) * 0.07, oy = (dx / len) * 0.07;
        const cls = on ? s.molBondOn : s.molBond;
        // pull the line back only where an atom label is printed, so carbon skeletons stay joined up
        const t1 = (a1.el === "C" ? 0 : 0.24) / len;
        const t2 = (a2.el === "C" ? 0 : 0.24) / len;
        const x1 = a1.x + dx * t1, y1 = a1.y + dy * t1, x2 = a2.x - dx * t2, y2 = a2.y - dy * t2;
        return (
          <g key={i}>
            <line className={cls} x1={x1} y1={y1} x2={x2} y2={y2} />
            {b.order === 2 && (
              <line
                className={cls}
                x1={x1 + ox * 2 + dx * 0.14}
                y1={y1 + oy * 2 + dy * 0.14}
                x2={x2 + ox * 2 - dx * 0.14}
                y2={y2 + oy * 2 - dy * 0.14}
              />
            )}
          </g>
        );
      })}
      {mol.atoms.map((a, i) =>
        a.el === "C" ? null : (
          <text key={i} className={s.molAtom} x={a.x} y={a.y} textAnchor="middle" dominantBaseline="central">
            {a.el}
          </text>
        ),
      )}
      {centre !== null && <circle className={s.molCentre} cx={mol.atoms[centre].x} cy={mol.atoms[centre].y} r={0.26} />}
    </svg>
  );
}

export function FingerprintFigure() {
  const [molIdx, setMolIdx] = useState(1);
  const [radius, setRadius] = useState(2);
  const [nBits, setNBits] = useState(2048);
  const [step, setStep] = useState(0);
  const [playing, setPlaying] = useState(false);

  const mol = MOLECULES[molIdx];
  const envs = useMemo(() => fingerprint(mol, radius, nBits), [mol, radius, nBits]);
  const nb = useMemo(() => neighbours(mol), [mol]);

  // changing what is being hashed starts the walk again
  const restart = (fn: () => void) => { fn(); setStep(0); setPlaying(false); };
  useEffect(() => {
    if (!playing) return;
    const id = setInterval(() => {
      setStep(v => {
        if (v + 1 >= envs.length) { setPlaying(false); return v; }
        return v + 1;
      });
    }, 420);
    return () => clearInterval(id);
  }, [playing, envs.length]);

  const shown = envs.slice(0, step + 1);
  const cur = envs[Math.min(step, envs.length - 1)];
  const members = cur ? ball(mol, nb, cur.atom, cur.radius) : [];

  // every bit that is on, and the bits two different substructures have landed on
  const owners = new Map<number, number[]>();
  for (const e of shown) owners.set(e.bit, [...(owners.get(e.bit) ?? []), e.id]);
  const collisions = [...owners.values()].filter(ids => new Set(ids).size > 1).length;
  const rows = Math.ceil(nBits / COLS);
  const onShown = Math.round(useTween(owners.size, 380));
  const collisionsShown = Math.round(useTween(collisions, 380));

  return (
    <Figure
      n={2}
      onFirstView={() => { setStep(0); setPlaying(true); }}
      title="A molecule, hashed into bits"
      controls={
        <>
          <Seg
            label="Molecule"
            value={molIdx}
            onChange={v => restart(() => setMolIdx(v))}
            options={MOLECULES.map((m, i) => ({ value: i, label: m.name }))}
          />
          <Seg
            label="Radius"
            value={radius}
            onChange={v => restart(() => setRadius(v))}
            options={[0, 1, 2].map(r => ({ value: r, label: String(r) }))}
          />
          <Seg
            label="Folded to"
            value={nBits}
            onChange={v => restart(() => setNBits(v))}
            options={[2048, 1024, 128].map(b => ({ value: b, label: String(b) }))}
          />
        </>
      }
      setup={
        <>
          <p>
            Every heavy atom starts with an identifier hashed from what it is: element, how many heavy
            neighbours it has, how many hydrogens, whether it is aromatic. Each round then folds in the sorted
            list of <code>(bond order, neighbour identifier)</code> pairs, so after <code>r</code> rounds an
            atom&rsquo;s identifier stands for everything within <code>r</code> bonds of it.
          </p>
          <p>
            Each identifier is taken modulo the fingerprint length and that bit is set, which is the folding
            step: the identifiers are 32-bit, the vector is 2,048 long, so different substructures can land on
            the same bit. The same substructure found twice sets its bit once. Aster uses radius 2 folded to
            2,048 bits, chirality-aware, from RDKit; this runs the same loop in your browser on a drawn-by-hand
            skeleton, with hydrogens implied.
          </p>
        </>
      }
      caption={
        <>
          Left: the substructure being hashed right now, one atom and everything within {radius}{" "}
          {radius === 1 ? "bond" : "bonds"} of it. Right: the identifier it produces and the bit it lands on.
          Step through it, change the radius, or fold the same molecule into 128 bits to watch collisions
          appear.
        </>
      }
    >
      <Pane label="What is being hashed">
        <MolView
          mol={mol}
          members={members}
          centre={cur ? cur.atom : null}
          radius={cur?.radius ?? 0}
          live={playing}
        />
        <div className={s.stats}>
          <Readout label="atom" value={cur ? cur.label : "—"} />
          <Readout label="radius" value={cur ? cur.radius : "—"} />
          <Readout label="atoms in it" value={members.length} />
        </div>
        <div className={s.stats} style={{ marginTop: "0.9rem" }}>
          <Btn onClick={() => setPlaying(p => !p)}>{playing ? "Pause" : "Play"}</Btn>
          <Btn onClick={() => { setPlaying(false); setStep(v => Math.max(0, v - 1)); }} disabled={step === 0}>
            Back
          </Btn>
          <Btn
            onClick={() => { setPlaying(false); setStep(v => Math.min(envs.length - 1, v + 1)); }}
            disabled={step >= envs.length - 1}
          >
            Next
          </Btn>
          <Readout label="step" value={`${step + 1} / ${envs.length}`} />
        </div>
      </Pane>

      <Pane label="What the model is given">
        <svg className={s.bitGrid} viewBox={`0 0 ${COLS * CELL} ${rows * CELL}`} role="img" aria-label="fingerprint bits">
          <defs>
            <pattern id="fp-cell" width={CELL} height={CELL} patternUnits="userSpaceOnUse">
              <rect width={CELL - 1} height={CELL - 1} fill="var(--rule)" />
            </pattern>
          </defs>
          <rect width={COLS * CELL} height={rows * CELL} fill="url(#fp-cell)" />
          {shown.map(e => (
            <rect
              key={`${e.id}-${e.bit}`}
              className={s.pop}
              x={(e.bit % COLS) * CELL}
              y={Math.floor(e.bit / COLS) * CELL}
              width={CELL - 1}
              height={CELL - 1}
              fill={e === cur ? "var(--warm)" : "var(--accent)"}
            />
          ))}
          {cur && (
            <rect
              key={`flash-${cur.id}-${cur.bit}`}
              className={s.flash}
              x={(cur.bit % COLS) * CELL}
              y={Math.floor(cur.bit / COLS) * CELL}
              width={CELL - 1}
              height={CELL - 1}
              fill="none"
              stroke="var(--warm)"
              strokeWidth={1}
            />
          )}
        </svg>
        <div className={s.stats}>
          <Readout label="substructures" value={shown.length} />
          <Readout label="bits on" value={onShown} />
          <Readout label="collisions" value={collisionsShown} />
          <Readout label="length" value={nBits} />
        </div>

        <div className={s.rows} style={{ marginTop: "0.9rem" }}>
          <div className={`${s.row} ${s.rowHead}`}>
            <span>atom</span>
            <span>r</span>
            <span>identifier</span>
            <span>bit</span>
          </div>
          {[...shown].reverse().map(e => (
            <div key={e.id} className={`${s.row}${e === cur ? ` ${s.live}` : ""}`}>
              <span>{e.label}</span>
              <span>{e.radius}</span>
              <span>0x{e.id.toString(16).padStart(8, "0")}</span>
              <span>{e.bit}</span>
            </div>
          ))}
        </div>
      </Pane>
    </Figure>
  );
}
