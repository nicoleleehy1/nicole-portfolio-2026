"use client";

import { useEffect, useMemo, useState } from "react";
import { Btn, Figure, Pane, Readout, Seg, figStyles as s } from "@/components/figure/figure";
import { useReducedMotion, useTweenAll } from "@/components/figure/motion";
import { rgbOf, useCanvas } from "./canvas";
import { DATA } from "./data";
import { placed, r2, settle } from "./net";
import l from "./life.module.css";

const F = DATA.fate;
const SIZE = F.size;
type View = "ladder" | "moved";

function Thumb({ cells }: { cells: readonly (readonly number[])[] }) {
  const rs = cells.map(c => c[0]), cs = cells.map(c => c[1]);
  const r0 = Math.min(...rs), c0 = Math.min(...cs);
  const side = Math.max(Math.max(...rs) - r0, Math.max(...cs) - c0) + 1;
  return (
    <svg viewBox={`-0.5 -0.5 ${side + 1} ${side + 1}`} aria-hidden>
      {cells.map(([r, c], i) => <rect key={i} x={c - c0} y={r - r0} width={0.9} height={0.9} fill="currentColor" />)}
    </svg>
  );
}

// its own component so the canvas sizes itself when this view is opened
function Board({ frame }: { frame: Uint8Array }) {
  const canvas = useCanvas((ctx, w) => {
    const glow = rgbOf(ctx.canvas, "--glow");
    const cell = w / SIZE;
    ctx.clearRect(0, 0, w, w);
    ctx.fillStyle = `rgba(${glow}, 0.95)`;
    for (let i = 0; i < frame.length; i++)
      if (frame[i]) ctx.fillRect((i % SIZE) * cell + 1, Math.floor(i / SIZE) * cell + 1, cell - 2, cell - 2);
  });
  return <canvas ref={canvas} className={l.canvas} data-ratio="1" aria-label="the selected pattern running" />;
}

const W = 420;
const H = 220;
const L = 30;
const B = 40;
const ARMS = [
  { key: "net_accuracy", label: "network", color: "var(--ink-strong)" },
  { key: "hand_feature_accuracy", label: "hand features", color: "var(--accent)" },
  { key: "majority_baseline", label: "coin", color: "var(--faint)" },
] as const;

export function FateFigure() {
  const [view, setView] = useState<View>("ladder");
  const [sel, setSel] = useState(0);
  const [frame, setFrame] = useState(0);
  const [playing, setPlaying] = useState(false);
  const quiet = useReducedMotion();
  const v = F.variants[sel];
  const sim = useMemo(() => settle(placed(v.cells, SIZE), SIZE, F.cap), [v]);
  const last = sim.frames.length - 1;

  useEffect(() => {
    if (!playing) return;
    const id = setInterval(() => {
      setFrame(f => {
        if (f >= last) { setPlaying(false); return f; }
        return f + 1;
      });
    }, quiet ? 200 : 70);
    return () => clearInterval(id);
  }, [playing, last, quiet]);

  const play = (i: number) => { setSel(i); setFrame(0); setPlaying(true); };
  const [grown, setGrown] = useState(true);
  const barTarget = useMemo(() => F.rungs.flatMap(r => ARMS.map(a => (grown ? r[a.key] : 0))), [grown]);
  const bars = useTweenAll(barTarget, 900);
  const gw = (W - L - 8) / F.rungs.length;
  const y = (p: number) => 8 + (1 - p) * (H - B - 8);

  return (
    <Figure
      n={5}
      onFirstView={() => { setGrown(false); requestAnimationFrame(() => setGrown(true)); }}
      title="Asking for the fate instead of the next frame"
      controls={
        <>
          <Seg label="Boards" value={view} onChange={x => { setView(x); if (x === "moved") play(0); }} options={[{ value: "ladder", label: "density windows" }, { value: "moved", label: "r-pentomino, one cell moved" }]} />
          {view === "moved" && <Btn onClick={() => play(sel)}>{playing ? "Running" : "Replay"}</Btn>}
        </>
      }
      setup={
        <>
          <p>
            {"The question: will a random 16×16 board still be changing after a threshold number of generations? "}
            {"Labels come from running Life until the board repeats itself with a period of 1 to 4, capped at 300. "}
            {"The threshold is set at each window's median lifespan, so the coin is about 50%. An eight-channel "}
            {"convolutional network and a logistic regression on nineteen hand-picked statistics (density and the "}
            {"share of cells in each centre-and-count group) see the same boards."}
          </p>
          <p>
            {"The one-cell test takes the r-pentomino and moves each of its five cells by one of three offsets: "}
            {"fifteen variants, all with five live cells. Their lifespans here are recomputed in your browser and "}
            {"match the repo's. The network scores them with the model from the all-densities window."}
          </p>
        </>
      }
      caption={
        view === "ladder" ? (
          <>
            {"Accuracy on held-out boards, as the density window narrows from all densities to 0.25–0.45. The "}
            {"network and the hand features fall together, and by the narrowest window both are at or below the "}
            {"coin. Switch to the r-pentomino to see why."}
          </>
        ) : (
          <>
            {"Pick a variant to run it to the point where it repeats. Moving one cell turns 67 generations into "}
            {"anything from 1 to 67, and the network gives every one of them the same 0.002 chance of being "}
            {"long-lived, because the only thing it reads, the density, never changes."}
          </>
        )
      }
    >
      {view === "ladder" ? (
        <Pane wide label="Accuracy by density window">
          <svg className={s.chart} viewBox={`0 0 ${W} ${H}`} role="img" aria-label="fate accuracy by density window">
            {[0, 0.5, 1].map(p => (
              <g key={p}>
                <line x1={L} x2={W - 8} y1={r2(y(p))} y2={r2(y(p))} className={s.axis} strokeDasharray={p === 0.5 ? "3 3" : undefined} />
                <text x={L - 5} y={r2(y(p) + 3)} textAnchor="end" className={s.tick}>{p}</text>
              </g>
            ))}
            {F.rungs.map((r, ri) => (
              <g key={r.density_window}>
                {ARMS.map((a, ai) => {
                  const val = bars[ri * 3 + ai] ?? 0;
                  const bw = (gw - 14) / 3;
                  const x = L + ri * gw + 7 + ai * bw;
                  return <rect key={a.key} x={r2(x)} y={r2(y(val))} width={r2(bw - 2)} height={r2(y(0) - y(val))} fill={a.color} opacity={0.85} />;
                })}
                <text x={r2(L + ri * gw + gw / 2)} y={H - B + 14} textAnchor="middle" className={s.tick}>{r.density_window.replace("all densities", "all")}</text>
                <text x={r2(L + ri * gw + gw / 2)} y={H - B + 26} textAnchor="middle" className={s.tick}>{`spread ${r.net_prediction_spread}`}</text>
              </g>
            ))}
          </svg>
          <div className={s.legend}>
            {ARMS.map(a => <span key={a.key}><i style={{ background: a.color }} />{a.label}</span>)}
          </div>
          <p className={s.note}>
            {"“Spread” is how much the network's predictions vary from board to board. It falls from 0.42 to "}
            {"0.0015: in the narrow windows the network has stopped guessing and gives almost every board the same "}
            {"answer. Inside the 0.25–0.45 band, density correlates 0.04 with lifespan, so there is nothing left for "}
            {"it to read."}
          </p>
        </Pane>
      ) : (
        <>
          <Pane label="Five cells, one of them moved">
            <div className={l.thumbs}>
              {F.variants.map((x, i) => (
                <button key={x.name} type="button" className={`${l.thumbBtn}${i === sel ? ` ${l.on}` : ""}${x.long ? ` ${l.long}` : ""}`} onClick={() => play(i)} aria-label={`${x.name}, lifespan ${x.life}`}>
                  <Thumb cells={x.cells} />
                  <span>{x.life}</span>
                </button>
              ))}
            </div>
            <p className={s.note}>
              {"The first is the r-pentomino itself. White numbers are the two that outlive the threshold of "}
              <b>{F.threshold}</b>
              {" generations; the network calls all sixteen short-lived, so it is right on fourteen for the "}
              {"wrong reason and wrong on exactly the two that matter."}
            </p>
          </Pane>
          <Pane label={sel === 0 ? "The r-pentomino" : v.name}>
            <Board frame={sim.frames[Math.min(frame, last)]} />
            <div className={s.stats}>
              <Readout label="generation" value={`${Math.min(frame, last)} / ${sim.lifespan}`} />
              <Readout label="lifespan" value={sim.capped ? `${F.cap}+` : sim.lifespan} />
              <Readout label="network: chance it's long-lived" value={v.p.toFixed(3)} />
            </div>
          </Pane>
        </>
      )}
    </Figure>
  );
}
