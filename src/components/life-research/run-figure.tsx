"use client";

import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { Btn, Figure, Pane, Readout, Seg, figStyles as s } from "@/components/figure/figure";
import { useReducedMotion } from "@/components/figure/motion";
import { rgbOf, useCanvas } from "./canvas";
import { DATA } from "./data";
import { LIFE, forward, lifeStep, placed, relu, rng, toNet } from "./net";
import { NetDiagram, runLayers } from "./net-diagram";
import { PredictMode } from "./predict-mode";
import { TrainMode } from "./train-mode";
import l from "./life.module.css";

const SIZE = 32;
const START: Record<string, () => Uint8Array> = {
  glider: () => placed([[0, 1], [1, 2], [2, 0], [2, 1], [2, 2]], SIZE),
  "r-pentomino": () => placed([[0, 1], [0, 2], [1, 0], [1, 1], [2, 1]], SIZE),
  soup: () => {
    const r = rng(7);
    return Uint8Array.from({ length: SIZE * SIZE }, () => (r() < 0.37 ? 1 : 0));
  },
};
const NETS = DATA.nets.filter(n => n.m === 1);

// One small board-sized map of a single layer's output.
function LayerMap({ values, max, label, note, focus }: { values: Float32Array; max: number; label: string; note: string; focus: number | null }) {
  const ref = useCanvas((ctx, w) => {
    const el = ctx.canvas;
    const teal = rgbOf(el, "--accent"), ink = rgbOf(el, "--ink-strong");
    const cell = w / SIZE;
    ctx.clearRect(0, 0, w, w);
    for (let i = 0; i < values.length; i++) {
      const v = values[i] / (max || 1);
      if (v <= 0.001) continue;
      ctx.fillStyle = `rgba(${teal}, ${Math.min(1, 0.15 + 0.85 * v)})`;
      ctx.fillRect((i % SIZE) * cell, Math.floor(i / SIZE) * cell, cell, cell);
    }
    if (focus !== null) {
      ctx.strokeStyle = `rgba(${ink}, 0.9)`;
      ctx.lineWidth = Math.max(1, cell / 6);
      ctx.strokeRect((focus % SIZE) * cell, Math.floor(focus / SIZE) * cell, cell, cell);
    }
  });
  return (
    <div className={l.layerMap}>
      <canvas ref={ref} className={l.canvas} data-ratio="1" aria-label={label} />
      <span>{label}</span>
      <em>{note}</em>
    </div>
  );
}

function RunMode({ modeSeg }: { modeSeg: ReactNode }) {
  const [netIdx, setNetIdx] = useState(0);
  const [start, setStart] = useState("r-pentomino");
  const [playing, setPlaying] = useState(false);
  const [gen, setGen] = useState(0);
  const [wrong, setWrong] = useState(0);
  const [board, setBoard] = useState<Uint8Array>(() => START["r-pentomino"]());
  const [hover, setHover] = useState<number | null>(null);
  // a cell the reader clicked: the box stays on it until they click it again
  const [pinned, setPinned] = useState<number | null>(null);
  const quiet = useReducedMotion();

  const info = NETS[netIdx];
  const net = useMemo(() => toNet(info.w), [info]);
  const crowd = info.roles.indexOf("crowding");
  const comp = info.roles.indexOf("company");
  const layers = useMemo(() => runLayers(net, board, SIZE), [net, board]);

  // the cell the layer readout follows: the one under the pointer, else a pinned cell, else the first
  // cell (reading row by row) that this step changes
  const auto = useMemo(() => {
    for (let i = 0; i < board.length; i++) if (layers.next[i] !== board[i]) return i;
    return board.findIndex(v => v === 1);
  }, [board, layers]);
  const focus = hover ?? pinned ?? (auto >= 0 ? auto : null);

  const reset = (name = start) => {
    setBoard(START[name]());
    setPinned(null);
    setGen(0);
    setWrong(0);
  };

  // one generation: the network's own output becomes the board, and Life is computed alongside to check it
  const tick = () => {
    const truth = lifeStep(board, SIZE, LIFE);
    const next = layers.next;
    let bad = 0;
    for (let i = 0; i < next.length; i++) if (next[i] !== truth[i]) bad++;
    setBoard(next);
    setWrong(w => w + bad);
    setGen(g => g + 1);
  };

  const tickRef = useRef(tick);
  useEffect(() => {
    tickRef.current = tick;
  });
  useEffect(() => {
    if (!playing) return;
    const id = setInterval(() => tickRef.current(), quiet ? 500 : 220);
    return () => clearInterval(id);
  }, [playing, quiet]);
  useEffect(() => {
    if (gen < 240) return;
    const id = requestAnimationFrame(() => setPlaying(false));
    return () => cancelAnimationFrame(id);
  }, [gen]);

  const main = useCanvas((ctx, w) => {
    const el = ctx.canvas;
    const ink = rgbOf(el, "--ink-strong"), teal = rgbOf(el, "--accent"), glow = rgbOf(el, "--glow");
    const cell = w / SIZE;
    ctx.clearRect(0, 0, w, w);
    ctx.strokeStyle = `rgba(${glow}, 0.07)`;
    ctx.lineWidth = 1;
    for (let i = 1; i < SIZE; i++) {
      ctx.beginPath(); ctx.moveTo(i * cell, 0); ctx.lineTo(i * cell, w); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(0, i * cell); ctx.lineTo(w, i * cell); ctx.stroke();
    }
    // cells the network is about to bring to life, faintly, so the next frame is visible coming
    for (let i = 0; i < board.length; i++) {
      if (board[i] || !layers.next[i]) continue;
      ctx.fillStyle = `rgba(${teal}, 0.45)`;
      ctx.fillRect((i % SIZE) * cell + cell * 0.3, Math.floor(i / SIZE) * cell + cell * 0.3, cell * 0.4, cell * 0.4);
    }
    const pad = Math.max(1, cell * 0.12);
    for (let i = 0; i < board.length; i++) {
      if (!board[i]) continue;
      ctx.fillStyle = layers.next[i] ? `rgba(${ink}, 0.95)` : `rgba(${ink}, 0.4)`;
      ctx.fillRect((i % SIZE) * cell + pad, Math.floor(i / SIZE) * cell + pad, cell - 2 * pad, cell - 2 * pad);
    }
    if (focus !== null) {
      // solid when pinned or pointed at, dashed while it is just following the changes
      const chosen = hover !== null || pinned !== null;
      ctx.strokeStyle = `rgba(${teal}, 1)`;
      ctx.lineWidth = Math.max(1.5, cell / (chosen ? 5 : 7));
      ctx.setLineDash(chosen ? [] : [cell * 0.5, cell * 0.35]);
      const fr = Math.floor(focus / SIZE), fc = focus % SIZE;
      ctx.strokeRect((fc - 1) * cell, (fr - 1) * cell, 3 * cell, 3 * cell);
      ctx.setLineDash([]);
      if (pinned !== null) {
        const pr = Math.floor(pinned / SIZE), pc = pinned % SIZE;
        ctx.fillStyle = `rgba(${teal}, 1)`;
        ctx.beginPath();
        ctx.arc((pc + 0.5) * cell, (pr - 1) * cell, Math.max(2, cell / 4), 0, Math.PI * 2);
        ctx.fill();
      }
    }
  });

  const cellAt = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    const c = Math.floor(((e.clientX - r.left) / r.width) * SIZE), row = Math.floor(((e.clientY - r.top) / r.height) * SIZE);
    return c >= 0 && c < SIZE && row >= 0 && row < SIZE ? row * SIZE + c : null;
  };
  const onMove = (e: React.MouseEvent<HTMLCanvasElement>) => setHover(cellAt(e));
  // clicking pins the box to a cell and stops the clock, so that cell at that generation can be read
  // in the layers and the diagram; clicking the pinned cell again lets the box follow the changes
  const onClick = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const k = cellAt(e);
    if (k === null) return;
    if (k === pinned) { setPinned(null); return; }
    setPinned(k);
    setPlaying(false);
  };

  // the focus cell, layer by layer
  const fx = focus ?? 0;
  const fr = Math.floor(fx / SIZE), fcol = fx % SIZE;
  const nbr: number[] = [];
  for (let dr = -1; dr <= 1; dr++)
    for (let dc = -1; dc <= 1; dc++) nbr.push(board[((fr + dr + SIZE) % SIZE) * SIZE + ((fcol + dc + SIZE) % SIZE)]);
  const fc = forward(net, nbr);
  const count = nbr.reduce((a, b) => a + b, 0) - nbr[4];
  const maxL1 = [Math.max(...layers.l1[0], 0.001), Math.max(...layers.l1[1], 0.001)];
  const maxL2 = Math.max(...layers.l2, 0.001);
  const pAlive = 1 / (1 + Math.exp(-fc.logit));
  const bar = (v: number, max: number) => <i style={{ width: `${Math.round(Math.min(1, v / max) * 100)}%` }} />;

  const sizes = [
    { label: "first layer", n: 18, tone: "ink" },
    { label: "second layer", n: 2, tone: "teal" },
    { label: "output layer", n: 1, tone: "teal" },
    { label: "biases", n: 4, tone: "faint" },
  ];

  return (
    <Figure
      n={1}
      onFirstView={() => setPlaying(true)}
      title="A 25-weight network running Life"
      controls={
        <>
          {modeSeg}
          <Seg label="Start" value={start} onChange={v => { setStart(v); reset(v); }} options={Object.keys(START).map(k => ({ value: k, label: k }))} />
          <Seg label="Seed" value={netIdx} onChange={v => setNetIdx(v)} options={NETS.map((n, i) => ({ value: i, label: String(n.seed) }))} />
        </>
      }
      setup={
        <>
          <p>
            {"The network is a 3×3 convolution with two filters, a 1×1 convolution with one, and a sigmoid: "}
            {"25 weights, the smallest network that can hold one step of Life. Training drew a fresh random "}
            {"32×32 soup every step for 20,000 steps. These are the three seeds out of sixteen that came out "}
            {"exact, with the weights rounded to three decimals as the language models later saw them."}
          </p>
          <p>
            {"Nothing here is a recording. Every frame is the network's own output, computed in your browser "}
            {"from the 25 numbers on the right, and checked against Life computed directly. The diagram holds "}
            {"exactly the numbers a language model is given as printed text in the weight-reading test."}
          </p>
        </>
      }
      caption={
        <>
          {"Left: the network running Life from its own weights, live in your browser. Hover the board, or "}
          {"click a cell to pin it. Right: the whole network, one edge per weight, lit up for that cell (hover "}
          {"an edge to read its weight), and under it what each layer outputs at every cell this step. "}
          {"Switch seeds: the numbers change, the two counting units don't."}
        </>
      }
    >
      <Pane label="What it does">
        <canvas
          ref={main}
          className={l.canvas}
          data-ratio="1"
          aria-label="game of life board run by the network"
          onMouseMove={onMove}
          onMouseLeave={() => setHover(null)}
          onClick={onClick}
          style={{ cursor: "pointer" }}
        />
        <div className={s.stats}>
          <Btn onClick={() => setPlaying(p => !p)}>{playing ? "Pause" : "Play"}</Btn>
          <Btn onClick={() => { setPlaying(false); tick(); }}>Next</Btn>
          <Btn onClick={() => { setPlaying(false); reset(); }}>Reset</Btn>
          <Readout label="generation" value={gen} />
          <Readout label="alive" value={board.reduce((a, v) => a + v, 0)} />
          <Readout label="cells wrong" value={wrong} />
        </div>
        <p className={l.pinNote}>
          {pinned !== null
            ? `Pinned to cell (${Math.floor(pinned / SIZE)}, ${pinned % SIZE}) at generation ${gen}. Press Next or Play to watch that same cell move on, or click it again to unpin.`
            : "The box is the 3×3 neighbourhood the network reads for one cell. It follows the first cell that changes each generation; click any cell to pin it there."}
          {pinned !== null && (
            <>
              {" "}
              <button type="button" className={l.unpin} onClick={() => setPinned(null)}>Unpin</button>
            </>
          )}
        </p>
        <div className={s.legend}>
          <span><i style={{ background: "var(--ink-strong)" }} />alive, stays alive</span>
          <span><i style={{ background: "var(--ink-strong)", opacity: 0.4 }} />alive, about to die</span>
          <span><i style={{ background: "var(--accent)", opacity: 0.6 }} />about to be born</span>
        </div>

        <div className={l.sizeBar} aria-hidden>
          {sizes.map(z => (
            <i key={z.label} className={l[z.tone]} style={{ flexGrow: z.n }} />
          ))}
        </div>
        <div className={s.stats} style={{ marginTop: "0.6rem" }}>
          {sizes.map(z => <Readout key={z.label} label={z.label} value={z.n} />)}
        </div>
      </Pane>

      <Pane label="Inside the network">
        <NetDiagram net={net} roles={info.roles} x={nbr} fc={fc} maxL1={maxL1} maxL2={maxL2} />
        <div className={l.layers}>
          <LayerMap values={layers.l1[crowd]} max={maxL1[crowd]} label="layer 1 · crowding" note="too many neighbours" focus={focus} />
          <LayerMap values={layers.l1[comp]} max={maxL1[comp]} label="layer 1 · company" note="too few neighbours" focus={focus} />
          <LayerMap values={layers.l2} max={maxL2} label="layer 2" note="neither check fired" focus={focus} />
          <LayerMap values={layers.p} max={1} label="output" note="chance alive next" focus={focus} />
        </div>

        <div className={l.trace}>
          <span className={l.traceHead}>{`cell (${fr}, ${fcol}) · ${nbr[4] ? "alive" : "dead"} · ${count} live neighbour${count === 1 ? "" : "s"}`}</span>
          <span>layer 1 · crowding</span><span className={l.traceBar}>{bar(relu(fc.z1[crowd]), maxL1[crowd])}</span><b>{fc.h1[crowd].toFixed(2)}</b>
          <span>layer 1 · company</span><span className={l.traceBar}>{bar(relu(fc.z1[comp]), maxL1[comp])}</span><b>{fc.h1[comp].toFixed(2)}</b>
          <span>layer 2</span><span className={l.traceBar}>{bar(fc.h2[0], maxL2)}</span><b>{fc.h2[0].toFixed(2)}</b>
          <span>alive next</span><span className={l.traceBar}>{bar(pAlive, 1)}</span><b>{pAlive.toFixed(3)}</b>
        </div>
      </Pane>
      <p className={s.note} style={{ gridColumn: "1 / -1", marginTop: 0 }}>
          {"25 numbers: 21 edges and 4 biases. Nothing in them is labelled as a neighbour count, a birth or a "}
          {"death. One first-layer unit takes eight equal positive weights from the neighbours and nothing from "}
          {"the cell itself, which is the crowding check; the other takes equal negative weights from all of "}
          {"them, which is the company check. A language model gets these same numbers as printed text."}
        </p>
    </Figure>
  );
}

// Figure 1 has three views of the same 25-weight network: running Life from its finished weights,
// those weights being found by training, and a separate predictor guessing a board's fate before
// it plays out.
export type Mode = "run" | "train" | "predict";
export function RunFigure() {
  const [mode, setMode] = useState<Mode>("run");
  const modeSeg = (
    <Seg
      label="Show"
      value={mode}
      onChange={setMode}
      options={[
        { value: "run", label: "run it" },
        { value: "train", label: "train it" },
        { value: "predict", label: "predict the end" },
      ]}
    />
  );
  if (mode === "train") return <TrainMode modeSeg={modeSeg} />;
  if (mode === "predict") return <PredictMode modeSeg={modeSeg} />;
  return <RunMode modeSeg={modeSeg} />;
}
