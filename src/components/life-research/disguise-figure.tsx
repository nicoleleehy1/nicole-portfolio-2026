"use client";

import { useMemo, useState } from "react";
import { Btn, Figure, Pane, Readout, Seg, figStyles as s } from "@/components/figure/figure";
import { useTweenAll } from "@/components/figure/motion";
import { DATA } from "./data";
import { disguise, parseRule, r2, round3, score512, toNet } from "./net";

const ZOO = DATA.zoo;
const CELL = 20;

export function DisguiseFigure() {
  const [zi, setZi] = useState(0);
  const [seed, setSeed] = useState(911);
  const [mode, setMode] = useState<"plain" | "disguised">("plain");
  const z = ZOO[zi];
  const rule = parseRule(z.rule);
  const plain = useMemo(() => toNet(z.w), [z]);
  const d = useMemo(() => disguise(plain, seed), [plain, seed]);
  const shown = useMemo(() => round3(d.net), [d]);
  const k1 = plain.b1.length;
  // slot[j]: where original unit j sits once shuffled
  const slot = useMemo(() => { const out: number[] = []; d.p1.forEach((j, k) => { out[j] = k; }); return out; }, [d]);
  const on = mode === "disguised";

  // every original unit's ten numbers (nine weights and the bias), scaled or not
  const target = useMemo(
    () => Array.from({ length: k1 }, (_, j) => [...plain.W1.map(r => r[j]), plain.b1[j]].map(v => (on ? v * d.a[j] : v))).flat(),
    [plain, d, on, k1],
  );
  const vals = useTweenAll(target, 700);
  const pos = useTweenAll(useMemo(() => Array.from({ length: k1 }, (_, j) => (on ? slot[j] : j)), [on, slot, k1]), 700);
  const maxAbs = Math.max(...target.map(Math.abs), 1);
  const right = { plain: score512(plain, rule), disguised: score512(shown, rule) };
  const unitW = 3 * CELL + 10;
  const W = k1 * (unitW + 18);

  return (
    <Figure
      n={7}
      title="Disguising a network without changing what it does"
      controls={
        <>
          <Seg label="Rule" value={zi} onChange={setZi} options={ZOO.map((x, i) => ({ value: i, label: x.rule }))} />
          <Seg label="Weights" value={mode} onChange={setMode} options={[{ value: "plain", label: "as trained" }, { value: "disguised", label: "disguised" }]} />
          <Btn onClick={() => { setSeed(x => x + 1); setMode("disguised"); }}>New disguise</Btn>
        </>
      }
      setup={
        <>
          <p>
            {"relu(a·z) = a·relu(z) for any a > 0. So each hidden unit's incoming weights and bias can be multiplied "}
            {"by a random a between 0.2 and 5 and its outgoing weights divided by the same a, and then the units "}
            {"shuffled, without changing a single output. The networks here are the 53-weight (m = 2) ones from the "}
            {"rule zoo, one per rule; the stage 4 prompts used the same transformation."}
          </p>
          <p>{"The 512 check below runs both versions, after rounding to three decimals, in your browser."}</p>
        </>
      }
      caption={
        <>
          {"The four first-layer units, each drawn as its nine weights on the 3×3 neighbourhood with the bias "}
          {"underneath: teal positive, white negative, size by magnitude. As trained, the counting shape is "}
          {"plain to see: eight equal neighbour weights. Disguised, the units rescale and swap places, the "}
          {"telltale magnitudes are gone, and the network still gets all 512 right."}
        </>
      }
    >
      <Pane wide label={`First layer of a ${z.rule} network, ${on ? "disguised" : "as trained"}`}>
        <svg className={s.chart} viewBox={`0 0 ${W} ${3 * CELL + 46}`} role="img" aria-label="first-layer weights">
          {Array.from({ length: k1 }, (_, j) => {
            const x0 = (pos[j] ?? j) * (unitW + 18) + 9;
            const v = vals.slice(j * 10, j * 10 + 10);
            const sq = (val: number, x: number, y: number, key: string) => {
              const sz = r2(3 + (CELL - 5) * Math.sqrt(Math.min(1, Math.abs(val) / maxAbs)));
              return (
                <rect key={key} x={r2(x + (CELL - sz) / 2)} y={r2(y + (CELL - sz) / 2)} width={sz} height={sz} fill={val >= 0 ? "var(--accent)" : "var(--ink-strong)"} opacity={0.85} />
              );
            };
            return (
              <g key={j}>
                <rect x={r2(x0)} y={0} width={3 * CELL} height={3 * CELL} fill="none" stroke="var(--rule)" />
                {v.slice(0, 9).map((val, i) => sq(val, x0 + (i % 3) * CELL, Math.floor(i / 3) * CELL, `w${i}`))}
                {sq(v[9], x0 + CELL, 3 * CELL + 4, "b")}
                <text x={r2(x0 + 1.5 * CELL)} y={3 * CELL + 40} textAnchor="middle" className={s.tick}>{`unit ${j}${on ? ` ×${d.a[j].toFixed(2)}` : ""}`}</text>
              </g>
            );
          })}
        </svg>
        <div className={s.stats}>
          <Readout label="right of 512, as trained" value={right.plain} />
          <Readout label="right of 512, disguised" value={right.disguised} />
        </div>
        <table className={s.table} style={{ marginTop: "1rem" }}>
          <thead>
            <tr><th>Haiku 5.5, 64k cap</th><th>cases</th><th>as trained</th><th>disguised</th></tr>
          </thead>
          <tbody>
            <tr><td>name the rule, 53 weights</td><td>11</td><td>11 right · 9,512 tokens</td><td>11 right · 13,084 tokens</td></tr>
            <tr><td>run a board one step, 53 weights</td><td>4</td><td>99.6% of cells · 19,047</td><td>99.6% of cells · 33,202</td></tr>
            <tr><td>name the rule, 121 weights</td><td>6</td><td>–</td><td>6 right · 18,058 tokens</td></tr>
          </tbody>
        </table>
        <p className={s.note}>
          {"Disguising didn't cost Haiku any accuracy on the small networks. It cost tokens: about 40% more to "}
          {"name the rule and 75% more to run a board, which is what you'd expect if it was working the "}
          {"arithmetic out rather than spotting the shape."}
        </p>
      </Pane>
    </Figure>
  );
}
