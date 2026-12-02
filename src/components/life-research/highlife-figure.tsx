"use client";

import { useMemo, useState } from "react";
import { Figure, Pane, Readout, Seg, figStyles as s } from "@/components/figure/figure";
import { useTweenAll } from "@/components/figure/motion";
import { DATA } from "./data";
import { r2 } from "./net";

const ARMS = [
  { key: "life_counter_frozen_m4", label: "Life's first layer, frozen", w: "m=4" },
  { key: "random_frozen_m4", label: "random first layer, frozen", w: "m=4" },
  { key: "from_scratch_m4", label: "from scratch", w: "m=4" },
  { key: "true_count_frozen_m8", label: "exact counter, frozen", w: "m=8" },
  { key: "from_scratch_m8", label: "from scratch", w: "m=8" },
] as const;
type Metric = "six" | "other";
const W = 420;
const ROW = 34;
const L = 168;
const CELL = (W - L - 8) / 8;

export function HighLifeFigure() {
  const [metric, setMetric] = useState<Metric>("six");
  const [hover, setHover] = useState<{ arm: string; seed: number; six: number; other: number } | null>(null);
  const total = metric === "six" ? 28 : 484;
  const flat = useMemo(() => ARMS.flatMap(a => DATA.highlife[a.key].map(r => r[metric] / total)), [metric, total]);
  const shown = useTweenAll(flat, 600);
  const H = ARMS.length * ROW + 6;

  return (
    <Figure
      n={5}
      title="Retraining a Life network on HighLife"
      controls={<Seg label="Score" value={metric} onChange={setMetric} options={[{ value: "six", label: "the 28 new births" }, { value: "other", label: "the other 484" }]} />}
      setup={
        <p>
          {"HighLife (B36/S23) is Life plus one extra birth: a dead cell with six live neighbours comes alive. "}
          {"That is 28 of the 512 neighbourhoods; the other 484 have the same answer under both rules. Each arm "}
          {"is eight runs of 20,000 steps, scored exhaustively. The frozen arms keep their first layer fixed and "}
          {"only train the rest. The exact counter is relu(n + c/2 − t) at sixteen thresholds t, half a step apart."}
        </p>
      }
      caption={
        <>
          {"One bar per run, filled to the share it gets right. On the new births, Life's frozen counter gets "}
          {"exactly zero in seven of eight runs while being perfect everywhere else: it carries Life over whole "}
          {"and the head of a 121-weight network can't carve out a second birth band. With an exact counter and more width, "}
          {"every run learns HighLife."}
        </>
      }
    >
      <Pane wide label={metric === "six" ? "Dead cell, six neighbours: right of 28" : "Every other neighbourhood: right of 484"}>
        <svg className={s.chart} viewBox={`0 0 ${W} ${H}`} role="img" aria-label="HighLife runs by arm">
          {ARMS.map((a, ai) => {
            const runs = DATA.highlife[a.key];
            const exact = runs.filter(r => r.all === 512).length;
            return (
              <g key={a.key} transform={`translate(0 ${ai * ROW})`}>
                <text x={0} y={14} className={s.tick} style={{ fill: "var(--ink-strong)" }}>{a.label}</text>
                <text x={0} y={26} className={s.tick}>{`${a.w} · exact on all 512: ${exact}/8`}</text>
                {runs.map((r, i) => {
                  const v = shown[ai * 8 + i] ?? 0;
                  const x = L + i * CELL;
                  return (
                    <g key={r.seed} onMouseEnter={() => setHover({ arm: `${a.label}, ${a.w}`, ...r })} style={{ cursor: "default" }}>
                      <rect x={r2(x)} y={3} width={r2(CELL - 4)} height={ROW - 10} fill="none" stroke="var(--rule)" />
                      <rect x={r2(x)} y={r2(3 + (ROW - 10) * (1 - v))} width={r2(CELL - 4)} height={r2((ROW - 10) * v)} fill={metric === "six" ? "var(--ink-strong)" : "var(--accent)"} opacity={0.85} />
                    </g>
                  );
                })}
              </g>
            );
          })}
        </svg>
        <div className={s.stats}>
          <Readout label="run" value={hover ? `${hover.arm}, seed ${hover.seed}` : "hover a bar"} />
          <Readout label="new births right" value={hover ? `${hover.six} / 28` : "–"} />
          <Readout label="others right" value={hover ? `${hover.other} / 484` : "–"} />
        </div>
      </Pane>
    </Figure>
  );
}
