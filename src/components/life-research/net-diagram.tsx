"use client";

import { useMemo, useState } from "react";
import { figStyles as s } from "@/components/figure/figure";
import { forward, r2, type Net } from "./net";
import l from "./life.module.css";

// Every layer of the network, at every cell of the board, for one step.
export type Layers = { l1: Float32Array[]; l2: Float32Array; p: Float32Array; next: Uint8Array };
export function runLayers(net: Net, b: Uint8Array, size: number): Layers {
  const n = b.length;
  const l1 = [new Float32Array(n), new Float32Array(n)];
  const l2 = new Float32Array(n), p = new Float32Array(n), next = new Uint8Array(n);
  const x = new Uint8Array(9);
  for (let r = 0; r < size; r++)
    for (let c = 0; c < size; c++) {
      let i = 0;
      for (let dr = -1; dr <= 1; dr++)
        for (let dc = -1; dc <= 1; dc++) x[i++] = b[((r + dr + size) % size) * size + ((c + dc + size) % size)];
      const f = forward(net, x);
      const k = r * size + c;
      l1[0][k] = f.h1[0];
      l1[1][k] = f.h1[1];
      l2[k] = f.h2[0];
      p[k] = 1 / (1 + Math.exp(-f.logit));
      next[k] = f.logit > 0 ? 1 : 0;
    }
  return { l1, l2, p, next };
}

// The network drawn as what it is: nine inputs, two first-layer units, one second-layer unit, one
// output. Every edge is one weight, sized by its magnitude; hover one to read it. Nodes light up with
// what they compute for the cell being followed on the board, and hovering a unit shows its bias.
const POS = ["up-left", "up", "up-right", "left", "the cell itself", "right", "down-left", "down", "down-right"];
const DW = 420;
const DH = 300;
const X = [44, 205, 320, 395];
const yIn = (i: number) => 16 + i * 32;
const nodeY = (layer: number, i: number) => (layer === 0 ? yIn(i) : layer === 1 ? (i === 0 ? 92 : 214) : 153);
type Edge = { id: string; x1: number; y1: number; x2: number; y2: number; w: number; label: string };
type Hover = { kind: "edge"; e: Edge } | { kind: "node"; label: string; value: string } | null;

export function NetDiagram({ net, roles, x, fc, maxL1, maxL2 }: { net: Net; roles: string[]; x: number[]; fc: ReturnType<typeof forward>; maxL1: number[]; maxL2: number }) {
  const [hover, setHover] = useState<Hover>(null);
  const unitName = (j: number) => `layer 1 · ${roles[j]}`;
  const edges = useMemo(() => {
    const name = (j: number) => `layer 1 · ${roles[j]}`;
    const out: Edge[] = [];
    net.W1.forEach((row, i) =>
      row.forEach((w, j) => out.push({ id: `a${i}${j}`, x1: X[0], y1: yIn(i), x2: X[1], y2: nodeY(1, j), w, label: `input ${i} (${POS[i]}) → ${name(j)}` })),
    );
    net.W2.forEach((row, i) => out.push({ id: `b${i}`, x1: X[1], y1: nodeY(1, i), x2: X[2], y2: nodeY(2, 0), w: row[0], label: `${name(i)} → layer 2` }));
    out.push({ id: "c", x1: X[2], y1: nodeY(2, 0), x2: X[3], y2: nodeY(2, 0), w: net.W3[0][0], label: "layer 2 → output (before the sigmoid)" });
    return out;
  }, [net, roles]);
  const maxW = Math.max(...edges.map(e => Math.abs(e.w)));
  const p = 1 / (1 + Math.exp(-fc.logit));
  const on = (e: Edge) => hover?.kind === "edge" && hover.e.id === e.id;

  const node = (cx: number, cy: number, fill: number, label: string, value: string, key: string, r = 13) => (
    <g key={key} onMouseEnter={() => setHover({ kind: "node", label, value })} onMouseLeave={() => setHover(null)} style={{ cursor: "default" }}>
      <circle cx={cx} cy={cy} r={r} fill="var(--panel-solid)" stroke="var(--edge)" strokeWidth={1} />
      <circle cx={cx} cy={cy} r={r} fill="var(--accent)" opacity={Math.round(Math.min(1, Math.max(0, fill)) * 100) / 100} />
    </g>
  );

  return (
    <div>
      <svg className={s.chart} style={{ maxWidth: "88%", margin: "0 auto" }} viewBox={`0 0 ${DW} ${DH}`} role="img" aria-label="the network's 25 weights as a diagram">
        {edges.map(e => (
          <g key={e.id} onMouseEnter={() => setHover({ kind: "edge", e })} onMouseLeave={() => setHover(null)}>
            <line
              x1={e.x1} y1={e.y1} x2={e.x2} y2={e.y2}
              stroke={e.w >= 0 ? "var(--accent)" : "var(--ink-strong)"}
              strokeWidth={r2(0.4 + 4.2 * (Math.abs(e.w) / maxW))}
              opacity={hover ? (on(e) ? 1 : 0.15) : Math.abs(e.w) < 0.01 ? 0.25 : 0.7}
            />
            <line x1={e.x1} y1={e.y1} x2={e.x2} y2={e.y2} stroke="transparent" strokeWidth={9} style={{ cursor: "crosshair" }}>
              <title>{`${e.label}: ${e.w.toFixed(3)}`}</title>
            </line>
          </g>
        ))}
        {x.map((v, i) => node(X[0], yIn(i), v, `input ${i}: ${POS[i]}`, v ? "alive" : "dead", `in${i}`, i === 4 ? 13 : 11))}
        {[0, 1].map(j => node(X[1], nodeY(1, j), fc.h1[j] / (maxL1[j] || 1), unitName(j), `bias ${net.b1[j].toFixed(3)} · output ${fc.h1[j].toFixed(2)}`, `h${j}`))}
        {node(X[2], nodeY(2, 0), fc.h2[0] / (maxL2 || 1), "layer 2", `bias ${net.b2[0].toFixed(3)} · output ${fc.h2[0].toFixed(2)}`, "g")}
        {node(X[3], nodeY(2, 0), p, "output", `bias ${net.b3.toFixed(3)} · chance alive ${p.toFixed(3)}`, "y")}
        <text x={X[0]} y={DH - 4} textAnchor="middle" className={s.tick}>input</text>
        <text x={X[1]} y={DH - 4} textAnchor="middle" className={s.tick}>layer 1</text>
        <text x={X[2]} y={DH - 4} textAnchor="middle" className={s.tick}>layer 2</text>
        <text x={X[3]} y={DH - 4} textAnchor="middle" className={s.tick}>output</text>
        {[0, 1].map(j => (
          <text key={j} x={X[1]} y={nodeY(1, j) + (j ? 30 : -22)} textAnchor="middle" className={s.tick}>{roles[j]}</text>
        ))}
      </svg>
      <div className={l.edgeRead}>
        {hover?.kind === "edge" ? (
          <>
            <span>{hover.e.label}</span>
            <b>{`weight ${hover.e.w.toFixed(3)}`}</b>
          </>
        ) : hover?.kind === "node" ? (
          <>
            <span>{hover.label}</span>
            <b>{hover.value}</b>
          </>
        ) : (
          <span>Hover an edge to read its weight, or a unit for its bias.</span>
        )}
      </div>
    </div>
  );
}

