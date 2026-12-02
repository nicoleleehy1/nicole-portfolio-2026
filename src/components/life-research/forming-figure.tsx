"use client";

import { useEffect, useState } from "react";
import { Btn, Figure, Pane, Readout, figStyles as s } from "@/components/figure/figure";
import { useReducedMotion } from "@/components/figure/motion";
import { DATA } from "./data";
import { r2 } from "./net";

const CLEAN = 0.05;
const RUNS = DATA.forming.map(r => {
  const counter = r.track.find(t => t[2] < CLEAN)?.[0] ?? null;
  return { ...r, counter };
});
const W = 420;
const H1 = 150;
const H2 = 110;
const L = 36;
const R = 8;
const MAX = 20000;
const x = (step: number) => L + (step / MAX) * (W - L - R);
// right of 512, on a scale from 300 to 512 because no run starts lower
const yRight = (v: number) => 8 + (1 - (v - 300) / 212) * (H1 - 26);
// layout spread on a log scale from 0.001 to 10
const ySpread = (v: number) => 8 + (1 - (Math.log10(Math.max(v, 0.001)) + 3) / 4) * (H2 - 26);

function verdict(r: (typeof RUNS)[number]) {
  if (r.first512 !== null && r.counter !== null && r.counter <= r.first512)
    return `clean counter at step ${r.counter.toLocaleString("en-US")}, all 512 right at ${r.first512.toLocaleString("en-US")}: the counter came ${(r.first512 - r.counter).toLocaleString("en-US")} steps first.`;
  if (r.first512 !== null) return `all 512 right at step ${r.first512.toLocaleString("en-US")} without any unit ever becoming a clean counter. It ends at a spread of ${r.track.at(-1)![2].toFixed(2)}.`;
  if (r.counter !== null) return `formed a clean counter at step ${r.counter.toLocaleString("en-US")} and still never got all 512 right (ends at ${r.final}).`;
  return `never formed a clean counter and never got all 512 right (ends at ${r.final}).`;
}

export function FormingFigure() {
  const [sel, setSel] = useState(1);
  const [head, setHead] = useState(MAX);
  const [playing, setPlaying] = useState(false);
  const quiet = useReducedMotion();
  const run = RUNS[sel];

  useEffect(() => {
    if (!playing) return;
    const id = setInterval(() => setHead(h => Math.min(MAX, h + 250)), quiet ? 120 : 45);
    return () => clearInterval(id);
  }, [playing, quiet]);
  useEffect(() => {
    if (!playing || head < MAX) return;
    const id = requestAnimationFrame(() => setPlaying(false));
    return () => cancelAnimationFrame(id);
  }, [playing, head]);

  // a replay starts the playhead at 0, before the first checkpoint, so always keep the first one
  const shown = run.track.filter(t => t[0] <= head);
  const pts = shown.length ? shown : run.track.slice(0, 1);
  const now = pts[pts.length - 1];
  const line = (f: (t: readonly number[]) => number) => pts.map((t, i) => `${i ? "L" : "M"}${r2(x(t[0]))},${r2(f(t))}`).join("");
  const replay = (i = sel) => { setSel(i); setHead(0); setPlaying(true); };

  const marks = (h: number) => (
    <>
      {run.counter !== null && run.counter <= head && (
        <line x1={r2(x(run.counter))} x2={r2(x(run.counter))} y1={4} y2={h - 16} stroke="var(--accent)" strokeDasharray="3 3" />
      )}
      {run.first512 !== null && run.first512 <= head && (
        <line x1={r2(x(run.first512))} x2={r2(x(run.first512))} y1={4} y2={h - 16} stroke="var(--ink-strong)" strokeDasharray="3 3" />
      )}
      {[0, 5000, 10000, 15000, 20000].map(v => (
        <text key={v} x={r2(x(v))} y={h - 3} textAnchor="middle" className={s.tick}>{v / 1000}k</text>
      ))}
    </>
  );

  return (
    <Figure
      n={4}
      wideLeft
      onFirstView={() => replay(1)}
      title="The counter forms before the rule does"
      controls={<Btn onClick={() => replay()}>{playing ? "Running" : "Replay training"}</Btn>}
      setup={
        <>
          <p>
            {"Twelve runs at m = 3 (85 weights), checkpointed every 250 steps. At each checkpoint the network is "}
            {"run on all 512 neighbourhoods. "}
            <b>clean counter</b>
            {" means some first-layer unit has a layout spread under 0.05, so it computes the count and nothing "}
            {"else. The ordering holds for any reasonable cut-off; 0.05 is the one the README uses."}
          </p>
        </>
      }
      caption={
        <>
          {"Recorded training runs, replayed. Top: how many of the 512 neighbourhoods the network gets right. "}
          {"Bottom: the layout spread of its most count-like unit, on a log scale. Teal marks the step a clean "}
          {"counter appears, white the step it first gets all 512. Pick seed 910 and 903 on the right for the "}
          {"two runs that break the pattern."}
        </>
      }
    >
      <Pane label={`Seed ${run.seed}, step ${now[0].toLocaleString("en-US")}`}>
        <svg className={s.chart} viewBox={`0 0 ${W} ${H1}`} role="img" aria-label="neighbourhoods right during training">
          {[300, 400, 512].map(v => (
            <g key={v}>
              <line x1={L} x2={W - R} y1={r2(yRight(v))} y2={r2(yRight(v))} className={s.axis} strokeDasharray={v === 512 ? undefined : "2 4"} />
              <text x={L - 5} y={r2(yRight(v) + 3)} textAnchor="end" className={s.tick}>{v}</text>
            </g>
          ))}
          <path d={line(t => yRight(t[1]))} fill="none" stroke="var(--ink-strong)" strokeWidth={1.4} />
          {marks(H1)}
        </svg>
        <svg className={s.chart} viewBox={`0 0 ${W} ${H2}`} role="img" aria-label="layout spread during training" style={{ marginTop: "0.4rem" }}>
          {[10, 1, 0.1, 0.01, 0.001].map(v => (
            <g key={v}>
              <line x1={L} x2={W - R} y1={r2(ySpread(v))} y2={r2(ySpread(v))} className={s.axis} strokeDasharray="2 4" />
              <text x={L - 5} y={r2(ySpread(v) + 3)} textAnchor="end" className={s.tick}>{v}</text>
            </g>
          ))}
          <line x1={L} x2={W - R} y1={r2(ySpread(CLEAN))} y2={r2(ySpread(CLEAN))} stroke="var(--accent)" opacity={0.5} />
          <path d={line(t => ySpread(t[2]))} fill="none" stroke="var(--accent)" strokeWidth={1.4} />
          {marks(H2)}
        </svg>
        <div className={s.stats}>
          <Readout label="right of 512" value={now[1]} />
          <Readout label="best unit spread" value={now[2].toFixed(3)} />
          <Readout label="cells wrong on soups" value={`${(now[3] * 100).toFixed(1)}%`} />
        </div>
        <p className={s.note}>{`Seed ${run.seed}: ${verdict(run)}`}</p>
      </Pane>
      <Pane label="All twelve runs">
        <table className={s.table}>
          <thead>
            <tr><th>seed</th><th>clean counter</th><th>all 512</th><th>lead</th></tr>
          </thead>
          <tbody>
            {RUNS.map((r, i) => (
              <tr key={r.seed} className={i === sel ? s.on : undefined} onClick={() => replay(i)} style={{ cursor: "pointer" }}>
                <td>{r.seed}</td>
                <td>{r.counter?.toLocaleString("en-US") ?? "never"}</td>
                <td>{r.first512?.toLocaleString("en-US") ?? `no (${r.final})`}</td>
                <td>{r.counter !== null && r.first512 !== null ? (r.first512 - r.counter).toLocaleString("en-US") : "–"}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <p className={s.note}>
          {"Seven runs get all 512 right. In six of them a clean counter showed up first, by 250 to 3,000 steps. "}
          {"Seed 910 got there without one, and 903 formed one and never got there, so the counter is the usual "}
          {"route rather than the only one."}
        </p>
      </Pane>
    </Figure>
  );
}
