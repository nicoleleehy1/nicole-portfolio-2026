"use client";

import { useEffect, useMemo, useState, type ReactNode } from "react";
import { Btn, Figure, Pane, Readout, Seg, figStyles as s } from "@/components/figure/figure";
import { useReducedMotion } from "@/components/figure/motion";
import { rgbOf, useCanvas } from "./canvas";
import { placed, r2, rng, settle } from "./net";
import { F, K, SIZE, T, fateProb } from "./fate-net";
import l from "./life.module.css";

// Guess first, then watch. The route 4 predictor (two 3x3 conv layers, mean pooling, one output,
// trained on 6,000 boards of every density) looks at the starting board once and calls whether it
// will still be changing after the threshold generation. Then the board plays out and the call is
// scored. The predictor runs in the browser from its exported weights.

const CHOICES = ["0.05", "0.10", "0.30", "0.60", "0.80", "r-pentomino"] as const;
type Choice = (typeof CHOICES)[number];
function makeBoard(choice: Choice, seed: number) {
  if (choice === "r-pentomino") return placed([[0, 1], [0, 2], [1, 0], [1, 1], [2, 1]], SIZE);
  const d = Number(choice), r = rng(seed * 7919 + Math.round(d * 100));
  return Uint8Array.from({ length: SIZE * SIZE }, () => (r() < d ? 1 : 0));
}

// the timeline under the board: generations 0 to the cap, the threshold the call is about, and
// where the board actually settled once that is known
const TW = 420;
const TH = 58;
const TL = 8;
const TR = 8;
const tx = (g: number) => r2(TL + (Math.min(g, F.cap) / F.cap) * (TW - TL - TR));

// accuracy by starting density on the held-out boards
const AW = 420;
const AH = 150;
const AL = 30;
const AB = 24;
const ax = (d: number) => r2(AL + d * (AW - AL - 8));
const ay = (a: number) => r2(8 + (1 - a) * (AH - AB - 8));

export function PredictMode({ modeSeg }: { modeSeg: ReactNode }) {
  const [choice, setChoice] = useState<Choice>("0.30");
  const [seed, setSeed] = useState(1);
  const [gen, setGen] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [tally, setTally] = useState<{ right: number; total: number; seen: string[] }>({ right: 0, total: 0, seen: [] });
  const quiet = useReducedMotion();

  const board = useMemo(() => makeBoard(choice, seed), [choice, seed]);
  const prob = useMemo(() => fateProb(board), [board]);
  const sim = useMemo(() => settle(board, SIZE, F.cap), [board]);
  const end = sim.frames.length - 1;
  const g = Math.min(gen, end);
  const frame = sim.frames[g];
  const density = board.reduce((a, v) => a + v, 0) / board.length;

  const callLong = prob > 0.5;
  const isLong = sim.lifespan > T;
  // the call can be judged once playback is past the threshold by more than the longest period the
  // settle test looks back over, or the board has finished
  const known = g >= Math.min(end, T + 5);
  const right = callLong === isLong;
  const key = `${choice}:${seed}`;

  const fresh = (c: Choice, sd: number) => {
    setChoice(c);
    setSeed(sd);
    setGen(0);
    setPlaying(true);
  };

  useEffect(() => {
    if (!playing) return;
    const id = setInterval(() => setGen(x => x + 1), quiet ? 300 : 70);
    return () => clearInterval(id);
  }, [playing, quiet]);
  useEffect(() => {
    if (gen < end) return;
    const id = requestAnimationFrame(() => setPlaying(false));
    return () => cancelAnimationFrame(id);
  }, [gen, end]);
  // count each board once, the first time its call is judged
  useEffect(() => {
    if (!known || tally.seen.includes(key)) return;
    const id = requestAnimationFrame(() =>
      setTally(t => (t.seen.includes(key) ? t : { right: t.right + (right ? 1 : 0), total: t.total + 1, seen: [...t.seen, key] })),
    );
    return () => cancelAnimationFrame(id);
  }, [known, key, right, tally.seen]);

  const canvas = useCanvas((ctx, w) => {
    const el = ctx.canvas;
    const ink = rgbOf(el, "--ink-strong"), glow = rgbOf(el, "--glow");
    const cell = w / SIZE;
    ctx.clearRect(0, 0, w, w);
    ctx.strokeStyle = `rgba(${glow}, 0.07)`;
    ctx.lineWidth = 1;
    for (let i = 1; i < SIZE; i++) {
      ctx.beginPath(); ctx.moveTo(i * cell, 0); ctx.lineTo(i * cell, w); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(0, i * cell); ctx.lineTo(w, i * cell); ctx.stroke();
    }
    const pad = Math.max(1, cell * 0.1);
    ctx.fillStyle = `rgba(${ink}, 0.95)`;
    for (let i = 0; i < frame.length; i++)
      if (frame[i]) ctx.fillRect((i % SIZE) * cell + pad, Math.floor(i / SIZE) * cell + pad, cell - 2 * pad, cell - 2 * pad);
  });

  const callText = callLong ? `still changing after generation ${T}` : `settled by generation ${T}`;
  const status = !known
    ? g === 0 && !playing
      ? "Press Play to watch it."
      : `Generation ${g}. Waiting to pass generation ${T}.`
    : `${isLong ? (sim.capped ? `Still changing at the ${F.cap}-generation cap` : `Settled at generation ${sim.lifespan}`) : `Settled at generation ${sim.lifespan}`}, so it was ${isLong ? "long" : "short"}-lived. The call was ${right ? "right" : "wrong"}.`;

  return (
    <Figure
      n={1}
      onFirstView={() => setPlaying(true)}
      title="Guess where it ends, then watch"
      controls={
        <>
          {modeSeg}
          <Seg label="Start" value={choice} onChange={c => fresh(c, seed + 1)} options={CHOICES.map(c => ({ value: c, label: c === "r-pentomino" ? c : `density ${c}` }))} />
        </>
      }
      setup={
        <>
          <p>
            {"This is the fate predictor from route 4, not the 25-weight network: two 3×3 convolution layers "}
            {`with ${K} channels, an average over the whole board, and one output, ${F.p.reduce((a, w) => a + (w as number[]).flat().length, 0).toLocaleString("en-US")} `}
            {`weights in all. It was trained on 6,000 random 16×16 boards of every density to say whether a board `}
            {`will still be changing after generation ${T}, the median lifespan in its training set, so a coin `}
            {"would be right half the time."}
          </p>
          <p>
            {`It scores ${F.accuracy} on 1,200 held-out boards. The board then plays out by Life on the same `}
            {`16×16 wrapping grid, up to a cap of ${F.cap} generations, and "settled" means it repeats itself `}
            {"with a period of 1 to 4, which is the test the labels were made with."}
          </p>
        </>
      }
      caption={
        <>
          {"The predictor sees the first frame only and makes its call before anything moves. Then the "}
          {"board plays out and the call is scored. Try the densities: it is right almost every time unless the "}
          {"board starts near 0.10 or 0.60, the two densities where boards switch between dying fast and "}
          {"lasting, because the live density is most of what it reads."}
        </>
      }
    >
      <Pane label="The board">
        <canvas ref={canvas} className={l.canvas} data-ratio="1" aria-label="the starting board playing out" />
        <svg className={s.chart} viewBox={`0 0 ${TW} ${TH}`} role="img" aria-label="generations played against the threshold">
          <rect x={TL} y={18} width={tx(F.cap) - TL} height={10} fill="var(--rule)" />
          <rect x={TL} y={18} width={tx(g) - TL} height={10} fill="var(--ink-strong)" opacity={0.6} />
          <line x1={tx(T)} x2={tx(T)} y1={10} y2={36} stroke="var(--accent)" strokeWidth={2} />
          <text x={tx(T) + 4} y={12} className={s.tick}>{`generation ${T}`}</text>
          {known && !sim.capped && (
            <g>
              <line x1={tx(sim.lifespan)} x2={tx(sim.lifespan)} y1={14} y2={32} stroke="var(--ink-strong)" strokeWidth={2} />
              <text x={tx(sim.lifespan)} y={48} textAnchor={sim.lifespan > F.cap * 0.8 ? "end" : "middle"} className={s.tick}>{`settled at ${sim.lifespan}`}</text>
            </g>
          )}
          <text x={TW - TR} y={48} textAnchor="end" className={s.tick}>{sim.capped && known ? `still going at ${F.cap}` : String(F.cap)}</text>
        </svg>
        <div className={s.stats}>
          <Btn onClick={() => { if (g >= end) setGen(0); setPlaying(p => !p); }}>{playing ? "Pause" : g >= end ? "Replay" : "Play"}</Btn>
          <Btn onClick={() => { setPlaying(false); setGen(end); }}>Skip to end</Btn>
          <Btn onClick={() => fresh(choice, seed + 1)} disabled={choice === "r-pentomino"}>New board</Btn>
          <Readout label="generation" value={g} />
          <Readout label="alive" value={frame.reduce((a, v) => a + v, 0)} />
        </div>
        <p className={l.pinNote}>{status}</p>
      </Pane>

      <Pane label="The predictor's call, from the first frame">
        <div className={l.call}>
          <span>it says</span>
          <b>{callText}</b>
          <span className={l.traceBar}><i style={{ width: `${Math.round(prob * 100)}%` }} /></span>
          <em>{`${Math.round(prob * 100)}% sure it keeps going`}</em>
          {known && <strong className={right ? l.callRight : l.callWrong}>{right ? "right" : "wrong"}</strong>}
        </div>
        <div className={s.stats}>
          <Readout label="starting density" value={density.toFixed(2)} />
          <Readout label="your boards" value={tally.total ? `${tally.right} of ${tally.total} right` : "none yet"} />
        </div>
        <svg className={s.chart} viewBox={`0 0 ${AW} ${AH}`} role="img" aria-label="the predictor's accuracy by starting density">
          {F.byDensity.map(b => (
            <rect
              key={b.lo}
              x={ax(b.lo) + 1}
              y={ay(b.acc)}
              width={ax(0.05) - ax(0) - 2}
              height={ay(0) - ay(b.acc)}
              fill={b.acc >= 0.75 ? "var(--accent)" : "var(--ink-strong)"}
              opacity={density >= b.lo && density < b.lo + 0.05 ? 1 : 0.45}
            >
              <title>{`density ${b.lo.toFixed(2)} to ${(b.lo + 0.05).toFixed(2)}: ${b.acc.toFixed(2)} on ${b.n} boards`}</title>
            </rect>
          ))}
          <line x1={AL} x2={AW - 8} y1={ay(0.5)} y2={ay(0.5)} stroke="var(--faint)" strokeDasharray="3 3" />
          <text x={AL - 4} y={ay(0.5) + 4} textAnchor="end" className={s.tick}>coin</text>
          <text x={AL - 4} y={ay(1) + 4} textAnchor="end" className={s.tick}>1</text>
          <line x1={ax(density)} x2={ax(density)} y1={4} y2={ay(0)} stroke="var(--accent)" strokeWidth={1.5} />
          {[0, 0.25, 0.5, 0.75, 1].map(d => (
            <text key={d} x={ax(d)} y={AH - 6} textAnchor="middle" className={s.tick}>{d}</text>
          ))}
        </svg>
        <p className={s.note}>
          {"Its accuracy on held-out boards by starting density, with this board's density marked. Very sparse "}
          {"boards die of loneliness and very dense ones of overcrowding; almost everything in between keeps "}
          {`going past generation ${T}. Where density decides the answer, the predictor is right. Near 0.10 `}
          {"and 0.60 the same density can go either way, and it drops towards a coin, because it has nothing "}
          {"else to go on. The r-pentomino, five cells that run for 67 generations on this grid, gets called "}
          {"short-lived: five live cells look like a sparse board."}
        </p>
      </Pane>
    </Figure>
  );
}
