"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Btn, Figure, Pane, Readout, Seg, figStyles as s } from "@/components/figure/figure";
import { useReducedMotion } from "@/components/figure/motion";
import { rgbOf, useCanvas } from "./canvas";
import { DATA } from "./data";
import { LIFE, forward, lifeStep, placed, relu, rng, toNet, type Net } from "./net";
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

// Every layer of the network, at every cell of the board, for one step.
type Layers = { l1: Float32Array[]; l2: Float32Array; p: Float32Array; next: Uint8Array };
function runLayers(net: Net, b: Uint8Array): Layers {
  const n = b.length;
  const l1 = [new Float32Array(n), new Float32Array(n)];
  const l2 = new Float32Array(n), p = new Float32Array(n), next = new Uint8Array(n);
  const x = new Uint8Array(9);
  for (let r = 0; r < SIZE; r++)
    for (let c = 0; c < SIZE; c++) {
      let i = 0;
      for (let dr = -1; dr <= 1; dr++)
        for (let dc = -1; dc <= 1; dc++) x[i++] = b[((r + dr + SIZE) % SIZE) * SIZE + ((c + dc + SIZE) % SIZE)];
      const f = forward(net, x);
      const k = r * SIZE + c;
      l1[0][k] = f.h1[0];
      l1[1][k] = f.h1[1];
      l2[k] = f.h2[0];
      p[k] = 1 / (1 + Math.exp(-f.logit));
      next[k] = f.logit > 0 ? 1 : 0;
    }
  return { l1, l2, p, next };
}

// The prompt a language model gets in stage 4, word for word: the architecture, then the weights.
const fmt = (v: number) => (Object.is(v, -0) ? 0 : v).toFixed(3).padStart(7);
function promptText(net: Net) {
  const mat = (rows: number[][]) => rows.map(r => `    [${r.map(fmt).join(", ")}]`).join("\n");
  return [
    "The network takes a grid of cells, each 0 (dead) or 1 (alive).",
    "The grid wraps around at the edges (a torus). For every cell it",
    "computes, using only that cell's 3x3 neighbourhood:",
    "",
    "  x  = the 9 neighbourhood values, row by row",
    "  h  = relu(x @ W1 + b1)        W1 is 9 x 2, b1 has 2 entries",
    "  g  = relu(h @ W2 + b2)        W2 is 2 x 1, b2 has 1 entry",
    "  y  = sigmoid(g @ W3 + b3)     W3 is 1 x 1",
    "",
    "The cell is alive in the next generation exactly when y > 0.5.",
    "",
    "The trained weights, rounded to three decimals:",
    "  W1 =",
    mat(net.W1),
    `  b1 = [${net.b1.map(fmt).join(", ")}]`,
    "  W2 =",
    mat(net.W2),
    `  b2 = [${net.b2.map(fmt).join(", ")}]`,
    "  W3 =",
    mat(net.W3),
    `  b3 = [${fmt(net.b3)}]`,
    "",
    "Which rule does this network run?",
    "",
  ].join("\n");
}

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

export function RunFigure() {
  const [netIdx, setNetIdx] = useState(0);
  const [start, setStart] = useState("r-pentomino");
  const [playing, setPlaying] = useState(false);
  const [gen, setGen] = useState(0);
  const [wrong, setWrong] = useState(0);
  const [board, setBoard] = useState<Uint8Array>(() => START["r-pentomino"]());
  const [hover, setHover] = useState<number | null>(null);
  const quiet = useReducedMotion();

  const info = NETS[netIdx];
  const net = useMemo(() => toNet(info.w), [info]);
  const crowd = info.roles.indexOf("crowding");
  const comp = info.roles.indexOf("company");
  const layers = useMemo(() => runLayers(net, board), [net, board]);
  const text = useMemo(() => promptText(net), [net]);

  // the cell the layer readout follows: the one under the pointer, or else the first cell this step changes
  const auto = useMemo(() => {
    for (let i = 0; i < board.length; i++) if (layers.next[i] !== board[i]) return i;
    return board.findIndex(v => v === 1);
  }, [board, layers]);
  const focus = hover ?? (auto >= 0 ? auto : null);

  const reset = (name = start) => {
    setBoard(START[name]());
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
      ctx.strokeStyle = `rgba(${teal}, 1)`;
      ctx.lineWidth = Math.max(1.5, cell / 7);
      const fr = Math.floor(focus / SIZE), fc = focus % SIZE;
      ctx.strokeRect((fc - 1) * cell, (fr - 1) * cell, 3 * cell, 3 * cell);
    }
  });

  const onMove = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    const c = Math.floor(((e.clientX - r.left) / r.width) * SIZE), row = Math.floor(((e.clientY - r.top) / r.height) * SIZE);
    if (c >= 0 && c < SIZE && row >= 0 && row < SIZE) setHover(row * SIZE + c);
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
            {"from the 25 numbers on the right, and checked against Life computed directly. The text on the "}
            {"right is the prompt a language model gets in the weight-reading test, word for word."}
          </p>
        </>
      }
      caption={
        <>
          {"Left: the network running Life from its own weights, live in your browser, with what each layer "}
          {"outputs at every cell this step. Hover the board to follow one cell through the layers. Right: what "}
          {"a language model is given when it has to work out the rule, the same network as printed numbers. "}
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
        />
        <div className={s.stats}>
          <Btn onClick={() => setPlaying(p => !p)}>{playing ? "Pause" : "Play"}</Btn>
          <Btn onClick={() => { setPlaying(false); tick(); }}>Next</Btn>
          <Btn onClick={() => { setPlaying(false); reset(); }}>Reset</Btn>
          <Readout label="generation" value={gen} />
          <Readout label="alive" value={board.reduce((a, v) => a + v, 0)} />
          <Readout label="cells wrong" value={wrong} />
        </div>
        <div className={s.legend}>
          <span><i style={{ background: "var(--ink-strong)" }} />alive, stays alive</span>
          <span><i style={{ background: "var(--ink-strong)", opacity: 0.4 }} />alive, about to die</span>
          <span><i style={{ background: "var(--accent)", opacity: 0.6 }} />about to be born</span>
        </div>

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

      <Pane label="What the model is given">
        <div className={l.stream} aria-label="the prompt a language model gets, scrolling">
          <pre className={`${l.streamText}${playing && !quiet ? ` ${l.flowing}` : ""}`}>
            {text}
            {playing && !quiet ? text : null}
          </pre>
        </div>
        <div className={l.sizeBar} aria-hidden>
          {sizes.map(z => (
            <i key={z.label} className={l[z.tone]} style={{ flexGrow: z.n }} />
          ))}
        </div>
        <div className={s.stats} style={{ marginTop: "0.6rem" }}>
          {sizes.map(z => <Readout key={z.label} label={z.label} value={z.n} />)}
        </div>
        <p className={s.note}>
          {"25 numbers. Nothing in them is labelled as a neighbour count, a birth or a death. One column of "}
          {"W1 has eight equal positive weights and a zero in the middle, which is the crowding check; the "}
          {"other has eight equal negative weights, which is the company check."}
        </p>
      </Pane>
    </Figure>
  );
}
