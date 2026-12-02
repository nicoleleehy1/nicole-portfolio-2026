"use client";

import { useMemo, useState } from "react";
import { Figure, Pane, Readout, Seg, figStyles as s } from "@/components/figure/figure";
import { useTweenAll } from "@/components/figure/motion";
import { DATA } from "./data";
import l from "./life.module.css";

type Run = { seed: number; ok: boolean; err: number };
type Row = { key: string; label: string; runs: readonly Run[]; paper?: number };
type View = "width" | "density" | "activation";

const WEIGHTS: Record<string, number> = { 1: 25, 2: 53, 3: 85, 4: 121, 6: 205 };
const ACT_ORDER = ["poly2", "square", "prelu", "silu", "leaky_relu", "relu", "sigmoid", "celu", "root_square", "tanh"];

const ROWS: Record<View, Row[]> = {
  width: Object.entries(DATA.width).map(([m, runs]) => ({ key: m, label: `m=${m} · ${WEIGHTS[m]} w`, runs })),
  density: [
    { key: "mixed", label: "mixed (default)", runs: DATA.width["1"] },
    ...Object.entries(DATA.dens).map(([d, runs]) => ({ key: d, label: `fixed ${d}`, runs })),
  ],
  activation: ACT_ORDER.map(a => ({
    key: a,
    label: a.replace("_", " "),
    runs: DATA.acts[a as keyof typeof DATA.acts],
    paper: DATA.paper[a as keyof typeof DATA.paper],
  })),
};

const NOTES: Record<View, string> = {
  width:
    "The rule fits in 25 weights, but gradient descent finds it there in 3 runs of 16. Each extra filter pair makes it easier, and by 205 weights every run lands on it.",
  density:
    "Same 25-weight network, but every training board drawn at one density. Only 0.38, close to where the most cells sit on the two, three and four neighbour boundaries, does as well as mixing densities.",
  activation:
    "The 2026 activation paper at minimal width, sixteen seeds each. The white tick is the paper's rate. Swapping relu for a learnable degree-2 polynomial takes the 25-weight network from 3 of 16 to 15 of 16.",
};

export function OddsFigure() {
  const [view, setView] = useState<View>("width");
  const [hover, setHover] = useState<{ row: string; run: Run } | null>(null);
  const rows = ROWS[view];
  const target = useMemo(() => rows.map(r => r.runs.filter(x => x.ok).length), [rows]);
  const counts = useTweenAll(target, 500);

  return (
    <Figure
      n={3}
      title="How often training finds the rule"
      controls={
        <Seg label="Vary" value={view} onChange={v => { setView(v); setHover(null); }} options={[{ value: "width", label: "width" }, { value: "density", label: "training density" }, { value: "activation", label: "activation" }]} />
      }
      setup={
        <>
          <p>
            {"Each square is one training run: 20,000 Adam steps at 1e-3 on batches of eight random 32×32 boards. "}
            {"A run counts as exact only if it gets every cell of 50 unseen boards right. Hollow squares are "}
            {"runs that never got there; hover one for the share of cells it still gets wrong."}
          </p>
          <p>
            {"m is the number of second-layer filters; the first layer has 2m. The activation runs swap relu in "}
            {"both hidden layers and leave everything else the same."}
          </p>
        </>
      }
      caption={
        <>
          {"Sixteen seeds per row, filled when the run came out exact. Switch between the three things I varied. "}
          {"Width and activation both move the odds a lot; density mostly doesn't, apart from one sweet spot."}
        </>
      }
    >
      <Pane wide label="Exact runs out of 16">
        <div className={l.runs} key={view}>
          {rows.map((r, ri) => (
            <div className={l.runRow} key={r.key}>
              <span>{r.label}</span>
              <div className={l.squares}>
                {r.runs.map((run, i) => (
                  <button
                    key={run.seed}
                    type="button"
                    aria-label={`seed ${run.seed}: ${run.ok ? "exact" : `${(run.err * 100).toFixed(1)}% of cells wrong`}`}
                    className={`${l.sq} ${s.pop}${run.ok ? ` ${l.ok}` : ""}${hover?.run === run ? ` ${l.hl}` : ""}`}
                    style={{ animationDelay: `${ri * 60 + i * 18}ms`, opacity: run.ok ? 1 : 0.35 + 0.65 * Math.min(1, run.err / 0.25) }}
                    onMouseEnter={() => setHover({ row: r.label, run })}
                    onFocus={() => setHover({ row: r.label, run })}
                  />
                ))}
                {r.paper !== undefined && (
                  <span className={l.paperTick} style={{ left: `${Math.round(r.paper * 16 * 18 - 1.5)}px` }} title={`paper: ${Math.round(r.paper * 100)}%`} />
                )}
              </div>
              <b>{Math.round(counts[ri] ?? 0)}/16</b>
            </div>
          ))}
        </div>
        <div className={s.stats}>
          <Readout label="run" value={hover ? `${hover.row}, seed ${hover.run.seed}` : "hover a square"} />
          <Readout label="cells wrong at the end" value={hover ? (hover.run.ok ? "0" : `${(hover.run.err * 100).toFixed(1)}%`) : "–"} />
        </div>
        <p className={s.note}>{NOTES[view]}</p>
      </Pane>
    </Figure>
  );
}
