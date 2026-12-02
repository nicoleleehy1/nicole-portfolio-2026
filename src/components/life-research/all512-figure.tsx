"use client";

import { useMemo, useState } from "react";
import { Btn, Figure, Pane, Readout, Seg, figStyles as s } from "@/components/figure/figure";
import { useTween } from "@/components/figure/motion";
import { DATA } from "./data";
import { ALL512, LIFE, countFit, headFrom, layoutSpread, r2, ruleSays, toNet } from "./net";

const W = 660;
const H = 300;
const L = 40;
const R = 10;
const T = 14;
const B = 34;
const GAP = 18; // between the dead-centre and live-centre halves
const GW = (W - L - R - GAP) / 18;
const gx = (c: number, n: number) => L + (c * 9 + n) * GW + (c ? GAP : 0);

// where each layout sits inside its group's column, the same on server and client
const slot = (() => {
  const seen = new Map<number, number>();
  const size = new Map<number, number>();
  for (const q of ALL512) size.set(q.c * 9 + q.n, (size.get(q.c * 9 + q.n) ?? 0) + 1);
  return ALL512.map(q => {
    const g = q.c * 9 + q.n;
    const i = seen.get(g) ?? 0;
    seen.set(g, i + 1);
    const k = size.get(g)!;
    return k === 1 ? 0.5 : 0.12 + (0.76 * i) / (k - 1);
  });
})();

const NETS = DATA.nets;
const label = (n: (typeof NETS)[number]) => `${n.m === 1 ? "25" : n.m === 2 ? "53" : "205"} w, seed ${n.seed}`;

export function All512Figure() {
  const [ni, setNi] = useState(0);
  const [unit, setUnit] = useState(1);
  const [mode, setMode] = useState<"trained" | "count">("trained");
  const [shown, setShown] = useState(true);

  const info = NETS[ni];
  const net = useMemo(() => toNet(info.w), [info]);
  const k1 = net.b1.length;
  const u = Math.min(unit, k1); // k1 means the output
  const calc = useMemo(() => {
    const { Z, fit } = countFit(net);
    const spreads = layoutSpread(net);
    const trainedLogit = ALL512.map(q => headFrom(net, Z[q.k]));
    const fitLogit = ALL512.map(q => headFrom(net, fit[q.k]));
    const right = (lg: number[]) => ALL512.filter(q => (lg[q.k] > 0) === ruleSays(LIFE, q.c, q.n)).length;
    return { Z, fit, spreads, trainedLogit, fitLogit, rightTrained: right(trainedLogit), rightFit: right(fitLogit) };
  }, [net]);

  const actual = u < k1 ? calc.Z.map(z => z[u]) : calc.trainedLogit;
  const fitted = u < k1 ? calc.fit.map(z => z[u]) : calc.fitLogit;
  // 0 = every unit replaced by its count-only fit, 1 = the network as trained
  const t = useTween(mode === "trained" ? 1 : 0, 650);
  const vals = actual.map((v, i) => fitted[i] + (v - fitted[i]) * t);

  const lo = Math.min(...actual, ...fitted, 0), hi = Math.max(...actual, ...fitted, 0);
  const pad = (hi - lo) * 0.06 || 1;
  const y = (v: number) => T + (1 - (v - lo + pad) / (hi - lo + 2 * pad)) * (H - T - B);
  const ticks = [lo, (lo + hi) / 2, hi].map(v => Math.round(v * 10) / 10);
  const role = u < k1 ? info.roles[u] : "output";

  return (
    <Figure
      n={2}
      onFirstView={() => { setShown(false); requestAnimationFrame(() => setShown(true)); }}
      title="Every question a one-step network can be asked"
      controls={
        <>
          <Seg label="Network" value={ni} onChange={v => { setNi(v); setUnit(NETS[v].roles.indexOf("crowding")); }} options={NETS.map((n, i) => ({ value: i, label: label(n) }))} />
          <div className={s.group}>
            <span className={s.groupLabel}>Unit</span>
            <Btn onClick={() => setUnit(x => (Math.min(x, k1) + k1) % (k1 + 1))}>‹</Btn>
            <Readout label="" value={u < k1 ? `${u} · ${role}` : "output"} />
            <Btn onClick={() => setUnit(x => (Math.min(x, k1) + 1) % (k1 + 1))}>›</Btn>
          </div>
          <Seg label="Inputs" value={mode} onChange={setMode} options={[{ value: "trained", label: "as trained" }, { value: "count", label: "count only" }]} />
        </>
      }
      setup={
        <>
          <p>
            {"A one-step network only ever looks at a 3×3 neighbourhood, so the 512 possible neighbourhoods are "}
            {"every input it can get. They fall into 18 groups by whether the centre is alive and how many of "}
            {"the eight neighbours are. Inside a group Life's answer is fixed, so a network that really counts "}
            {"gives every layout in a group the same value."}
          </p>
          <p>
            <b>layout spread</b>
            {" is the widest range of a unit's input inside any group, divided by the range of the group "}
            {"averages: 0 for a pure count. "}
            <b>count only</b>
            {" replaces every first-layer unit's input with its best straight-line fit in (count, centre), so "}
            {"the layout can no longer matter, and runs the rest of the network unchanged. Everything here is "}
            {"recomputed in your browser from the printed weights."}
          </p>
        </>
      }
      caption={
        <>
          {"Each dot is one of the 512 neighbourhoods, filled if Life says the cell is alive next. On the "}
          {"25-weight networks every column collapses to a point: the units are exact functions of the count, "}
          {"and switching to count only changes nothing. Pick the 205-weight network and step through its "}
          {"units: most are smeared by layout, and taking the layout away breaks 112 of its decisions."}
        </>
      }
    >
      <Pane wide label={`${u < k1 ? `Input to unit ${u} (${role})` : "Output logit"}, all 512 neighbourhoods`}>
        <svg className={s.chart} viewBox={`0 0 ${W} ${H}`} role="img" aria-label="activations on all 512 neighbourhoods">
          {ticks.map((v, i) => (
            <g key={i}>
              <line x1={L} x2={W - R} y1={r2(y(v))} y2={r2(y(v))} className={s.axis} strokeDasharray="2 4" />
              <text x={L - 6} y={r2(y(v) + 3)} textAnchor="end" className={s.tick}>{v}</text>
            </g>
          ))}
          <line x1={L} x2={W - R} y1={r2(y(0))} y2={r2(y(0))} stroke="var(--ink-strong)" strokeWidth={1} opacity={0.6} />
          <text x={W - R} y={r2(y(0) - 4)} textAnchor="end" className={s.tick} style={{ fill: "var(--ink-strong)" }}>
            {u < k1 ? "relu cut-off" : "alive / dead"}
          </text>
          {[0, 1].map(c =>
            Array.from({ length: 9 }, (_, n) => (
              <text key={`${c}${n}`} x={r2(gx(c, n) + GW / 2)} y={H - B + 14} textAnchor="middle" className={s.tick}>{n}</text>
            )),
          )}
          <text x={r2(gx(0, 0) + 4.5 * GW)} y={H - 4} textAnchor="middle" className={s.tick}>dead centre · live neighbours</text>
          <text x={r2(gx(1, 0) + 4.5 * GW)} y={H - 4} textAnchor="middle" className={s.tick}>live centre · live neighbours</text>
          {shown &&
            ALL512.map(q => {
              const alive = ruleSays(LIFE, q.c, q.n);
              return (
                <circle
                  key={q.k}
                  className={s.pop}
                  style={{ animationDelay: `${(q.c * 9 + q.n) * 40}ms` }}
                  cx={r2(gx(q.c, q.n) + slot[q.k] * GW)}
                  cy={r2(y(vals[q.k]))}
                  r={2.1}
                  fill={alive ? "var(--accent)" : "none"}
                  stroke={alive ? "none" : "var(--muted)"}
                  strokeWidth={0.8}
                  opacity={0.85}
                />
              );
            })}
        </svg>
        <div className={s.stats}>
          {u < k1 && <Readout label="layout spread" value={calc.spreads[u].toFixed(4)} />}
          <Readout label="decisions right, as trained" value={`${calc.rightTrained} / 512`} />
          <Readout label="decisions right, count only" value={`${calc.rightFit} / 512`} />
        </div>
        <div className={s.legend}>
          <span><i style={{ background: "var(--accent)", borderRadius: "50%" }} />alive next generation</span>
          <span><i style={{ border: "1px solid var(--muted)", borderRadius: "50%" }} />dead next generation</span>
        </div>
      </Pane>
    </Figure>
  );
}
