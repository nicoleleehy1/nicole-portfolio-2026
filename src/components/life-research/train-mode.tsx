"use client";

import { useEffect, useMemo, useState, type ReactNode } from "react";
import { Btn, Figure, Pane, Readout, Seg, figStyles as s } from "@/components/figure/figure";
import { useReducedMotion } from "@/components/figure/motion";
import { rgbOf, useCanvas } from "./canvas";
import { LIFE, forward, lifeStep, r2, rng, score512, toNet, type Weights } from "./net";
import { NetDiagram, runLayers } from "./net-diagram";
import { TRAIN } from "./train-data";
import l from "./life.module.css";

// The same 25 weights as the run view, watched while training finds them. Each frame is a saved
// checkpoint of a real run (every 50 steps up to step 8,000, then every 250), replayed from the
// weights alone: the board, the 512 count and the diagram are all recomputed from that checkpoint.

const SIZE = 32;
const SOUP = (() => {
  const r = rng(7);
  return Uint8Array.from({ length: SIZE * SIZE }, () => (r() < 0.37 ? 1 : 0));
})();
const TRUTH = lifeStep(SOUP, SIZE, LIFE);

const RUNS = TRAIN.map(run => {
  const nets = run.w.map(w => toNet(w as Weights));
  return { ...run, nets, wrong512: nets.map(n => 512 - score512(n)) };
});

// the training loss on the soup: mean cross-entropy between the network's chance of alive and
// Life's real next step. Unlike the counts, it moves on every checkpoint.
function boardLoss(p: Float32Array) {
  let sum = 0;
  for (let i = 0; i < p.length; i++) {
    const q = Math.min(1 - 1e-7, Math.max(1e-7, p[i]));
    sum -= TRUTH[i] ? Math.log(q) : Math.log(1 - q);
  }
  return sum / p.length;
}
const LIVE_NEXT = TRUTH.reduce((a, v) => a + v, 0);

// a small board-sized picture, for the soup and for Life's answer
function Mini({ cells, label }: { cells: Uint8Array; label: string }) {
  const ref = useCanvas((ctx, w) => {
    const ink = rgbOf(ctx.canvas, "--ink-strong");
    const cell = w / SIZE;
    ctx.clearRect(0, 0, w, w);
    ctx.fillStyle = `rgba(${ink}, 0.9)`;
    for (let i = 0; i < cells.length; i++)
      if (cells[i]) ctx.fillRect((i % SIZE) * cell + 0.5, Math.floor(i / SIZE) * cell + 0.5, cell - 1, cell - 1);
  });
  return (
    <div className={l.layerMap}>
      <canvas ref={ref} className={l.canvas} data-ratio="1" aria-label={label} />
      <span>{label}</span>
    </div>
  );
}

// the 25 numbers themselves, as the weight-reading models get them, lit when they moved this frame
function WeightList({ now, before }: { now: Weights; before: Weights }) {
  const flat = (w: Weights) => (w as unknown as unknown[]).flat(2) as number[];
  const a = flat(now), b = flat(before);
  const groups = [
    { label: "layer 1", from: 0, to: 18 },
    { label: "bias 1", from: 18, to: 20 },
    { label: "layer 2", from: 20, to: 22 },
    { label: "bias 2", from: 22, to: 23 },
    { label: "output", from: 23, to: 25 },
  ];
  return (
    <div className={l.weightList}>
      {groups.map(g => (
        <div key={g.label}>
          <span>{g.label}</span>
          <p>
            {a.slice(g.from, g.to).map((v, i) => (
              <i key={i} className={Math.abs(v - b[g.from + i]) >= 0.0005 ? l.moved : undefined}>{v.toFixed(3)}</i>
            ))}
          </p>
        </div>
      ))}
    </div>
  );
}

// the curve: neighbourhoods wrong against training step
const CW = 420;
const CH = 150;
const CL = 34;
const CB = 26;
const xAt = (step: number) => r2(CL + (step / 20000) * (CW - CL - 10));
const yAt = (wrong: number, max: number) => r2(10 + (1 - wrong / max) * (CH - CB - 10));

export function TrainMode({ modeSeg }: { modeSeg: ReactNode }) {
  const [runIdx, setRunIdx] = useState(0);
  const [frame, setFrame] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [hover, setHover] = useState<number | null>(null);
  const quiet = useReducedMotion();

  const run = RUNS[runIdx];
  const last = run.steps.length - 1;
  const f = Math.min(frame, last);
  const net = run.nets[f];
  const layers = useMemo(() => runLayers(net, SOUP, SIZE), [net]);
  let boardWrong = 0;
  for (let i = 0; i < TRUTH.length; i++) if (layers.next[i] !== TRUTH[i]) boardWrong++;
  const loss = boardLoss(layers.p);
  const losses = useMemo(() => run.nets.map(n => boardLoss(runLayers(n, SOUP, SIZE).p)), [run]);
  const maxLoss = Math.max(...losses, 0.01);

  useEffect(() => {
    if (!playing) return;
    const id = setInterval(() => setFrame(x => (x >= last ? x : x + 1)), quiet ? 400 : 110);
    return () => clearInterval(id);
  }, [playing, quiet, last]);
  useEffect(() => {
    if (frame < last) return;
    const id = requestAnimationFrame(() => setPlaying(false));
    return () => cancelAnimationFrame(id);
  }, [frame, last]);

  const board = useCanvas((ctx, w) => {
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
    const pad = Math.max(1, cell * 0.12);
    for (let i = 0; i < SOUP.length; i++) {
      const x = (i % SIZE) * cell, y = Math.floor(i / SIZE) * cell;
      // brightness is the network's chance that the cell is alive next, so it changes even while
      // every cell is still on the same side of a half
      const q = layers.p[i];
      if (q > 0.02) {
        ctx.fillStyle = `rgba(${ink}, ${Math.round(q * 95) / 100})`;
        ctx.fillRect(x + pad, y + pad, cell - 2 * pad, cell - 2 * pad);
      }
      if (layers.next[i] !== TRUTH[i]) {
        ctx.strokeStyle = `rgba(${teal}, 1)`;
        ctx.lineWidth = Math.max(1, cell / 7);
        ctx.strokeRect(x + pad / 2, y + pad / 2, cell - pad, cell - pad);
      }
    }
    if (hover !== null) {
      ctx.strokeStyle = `rgba(${teal}, 1)`;
      ctx.lineWidth = Math.max(1.5, cell / 5);
      ctx.strokeRect(((hover % SIZE) - 1) * cell, (Math.floor(hover / SIZE) - 1) * cell, 3 * cell, 3 * cell);
    }
  });

  const onMove = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    const c = Math.floor(((e.clientX - r.left) / r.width) * SIZE), row = Math.floor(((e.clientY - r.top) / r.height) * SIZE);
    setHover(c >= 0 && c < SIZE && row >= 0 && row < SIZE ? row * SIZE + c : null);
  };

  // the diagram follows the hovered cell, or the middle of the board
  const fx = hover ?? (SIZE / 2) * SIZE + SIZE / 2;
  const fr = Math.floor(fx / SIZE), fcol = fx % SIZE;
  const nbr: number[] = [];
  for (let dr = -1; dr <= 1; dr++)
    for (let dc = -1; dc <= 1; dc++) nbr.push(SOUP[((fr + dr + SIZE) % SIZE) * SIZE + ((fcol + dc + SIZE) % SIZE)]);
  const fc = forward(net, nbr);
  const maxL1 = [Math.max(...layers.l1[0], 0.001), Math.max(...layers.l1[1], 0.001)];
  const maxL2 = Math.max(...layers.l2, 0.001);
  const roles = run.roles ?? ["unit 1", "unit 2"];

  const maxWrong = Math.max(...run.wrong512, 1);
  const path = run.steps.map((st, i) => `${i ? "L" : "M"}${xAt(st)},${yAt(run.wrong512[i], maxWrong)}`).join(" ");
  const scrub = (e: React.MouseEvent<SVGSVGElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    const px = ((e.clientX - r.left) / r.width) * CW;
    let best = 0;
    run.steps.forEach((st, i) => { if (Math.abs(xAt(st) - px) < Math.abs(xAt(run.steps[best]) - px)) best = i; });
    setPlaying(false);
    setFrame(best);
  };
  const firstExact = run.wrong512.findIndex(v => v === 0);

  return (
    <Figure
      n={1}
      onFirstView={() => setPlaying(true)}
      title="The same 25 weights, being found"
      controls={
        <>
          {modeSeg}
          <Seg
            label="Seed"
            value={runIdx}
            onChange={v => { setRunIdx(v); setFrame(0); setPlaying(true); }}
            options={RUNS.map((r, i) => ({ value: i, label: r.ok ? String(r.seed) : `${r.seed} (fails)` }))}
          />
        </>
      }
      setup={
        <>
          <p>
            {"These are the training runs behind the run view, recorded again with a checkpoint every 50 steps "}
            {"up to step 8,000 and every 250 after that. They reproduce the saved weights exactly. Each step "}
            {"shows the network eight fresh random 32×32 boards and nudges all 25 weights to make its next-step "}
            {"guess closer to Life (Adam, learning rate 0.001, cross-entropy)."}
          </p>
          <p>
            {"Seeds 1 and 2 are two of the thirteen that never got there. The curve counts mistakes on all "}
            {"512 possible neighbourhoods, which is the whole of the rule, so zero means exact. A network that "}
            {"says every cell dies is wrong on exactly 140 of them, the 140 where Life has a cell alive next."}
          </p>
        </>
      }
      caption={
        <>
          {"Training, replayed from saved weights. Left: what this checkpoint predicts for one step of a "}
          {"random soup, with every cell it gets wrong ringed in teal, and its mistakes on all 512 "}
          {"neighbourhoods and its loss as training goes on; click the curve to jump. Right: the 25 weights at that "}
          {"checkpoint. Watch the two first-layer units turn into the crowding and company checks."}
        </>
      }
    >
      <Pane label="What this checkpoint predicts">
        <canvas
          ref={board}
          className={l.canvas}
          data-ratio="1"
          aria-label="the checkpoint's one-step prediction for a random soup"
          onMouseMove={onMove}
          onMouseLeave={() => setHover(null)}
        />
        <div className={s.stats}>
          <Btn onClick={() => { if (f >= last) setFrame(0); setPlaying(p => !p); }}>{playing ? "Pause" : f >= last ? "Replay" : "Play"}</Btn>
          <Readout label="training step" value={run.steps[f].toLocaleString("en-US")} />
          <Readout label="cells wrong on this board" value={`${boardWrong} / ${SIZE * SIZE}`} />
          <Readout label="loss" value={loss.toFixed(3)} />
          <Readout label="neighbourhoods wrong" value={`${run.wrong512[f]} / 512`} />
        </div>
        <svg className={s.chart} viewBox={`0 0 ${CW} ${CH}`} onClick={scrub} style={{ cursor: "pointer" }} role="img" aria-label="mistakes on the 512 neighbourhoods during training">
          {[0, 5000, 10000, 15000, 20000].map(st => (
            <g key={st}>
              <line x1={xAt(st)} x2={xAt(st)} y1={10} y2={CH - CB} stroke="var(--rule)" />
              <text x={xAt(st)} y={CH - CB + 14} textAnchor="middle" className={s.tick}>{st.toLocaleString("en-US")}</text>
            </g>
          ))}
          <text x={CL - 6} y={yAt(maxWrong, maxWrong) + 4} textAnchor="end" className={s.tick}>{maxWrong}</text>
          <text x={CL - 6} y={yAt(0, maxWrong) + 4} textAnchor="end" className={s.tick}>0</text>
          <line x1={CL} x2={CW - 10} y1={yAt(0, maxWrong)} y2={yAt(0, maxWrong)} stroke="var(--faint)" strokeDasharray="3 3" />
          <path d={losses.map((v, i) => `${i ? "L" : "M"}${xAt(run.steps[i])},${r2(10 + (1 - v / maxLoss) * (CH - CB - 10))}`).join(" ")} fill="none" stroke="var(--ink-strong)" strokeWidth={1} strokeDasharray="2 3" opacity={0.6} />
          <path d={path} fill="none" stroke="var(--ink-strong)" strokeWidth={1.4} opacity={0.35} />
          <path d={run.steps.slice(0, f + 1).map((st, i) => `${i ? "L" : "M"}${xAt(st)},${yAt(run.wrong512[i], maxWrong)}`).join(" ")} fill="none" stroke="var(--accent)" strokeWidth={2} />
          <circle cx={xAt(run.steps[f])} cy={yAt(run.wrong512[f], maxWrong)} r={4} fill="var(--accent)" />
          <text x={CW - 10} y={CH - 4} textAnchor="end" className={s.tick}>training step</text>
        </svg>
        <p className={s.note}>
          {firstExact >= 0
            ? `This run first gets all 512 right at step ${run.steps[firstExact].toLocaleString("en-US")}, and stays there.`
            : `This run never gets there: it ends with ${run.wrong512[last]} of the 512 wrong.`}
        </p>
        <div className={s.legend}>
          <span><i style={{ background: "var(--ink-strong)" }} />brighter = surer it is alive next</span>
          <span><i style={{ background: "transparent", outline: "2px solid var(--accent)", outlineOffset: "-2px" }} />wrong cell</span>
          <span><i style={{ background: "var(--accent)" }} />neighbourhoods wrong</span>
          <span><i style={{ background: "repeating-linear-gradient(90deg, var(--ink-strong) 0 2px, transparent 2px 5px)" }} />loss</span>
        </div>
        <div className={l.layers} style={{ gridTemplateColumns: "repeat(2, minmax(0, 1fr))" }}>
          <Mini cells={SOUP} label="the soup it's given" />
          <Mini cells={TRUTH} label={`Life's real next step · ${LIVE_NEXT} alive`} />
        </div>
        <p className={s.note}>
          {`"Cells wrong on this board" compares the checkpoint's guess for the soup with Life's real next `}
          {`step, cell by cell. A network that says every cell dies misses exactly the ${LIVE_NEXT} cells that `}
          {"are really alive next, which is why every run starts there. The loss is what training actually "}
          {"lowers. It starts falling a thousand or more steps before the counts move."}
        </p>
      </Pane>

      <Pane label={`The 25 weights at step ${run.steps[f].toLocaleString("en-US")}`}>
        <NetDiagram net={net} roles={roles} x={nbr} fc={fc} maxL1={maxL1} maxL2={maxL2} />
        <WeightList now={run.w[f] as Weights} before={run.w[Math.max(0, f - 1)] as Weights} />
        <p className={s.note}>
          {run.roles
            ? "For the first few thousand steps nothing seems to happen: the network says every cell dies, "
              + "and the curve sits at 140. Underneath, the eight neighbour edges into each first-layer unit are "
              + "drifting towards one shared value, the network finding that only the count of live neighbours "
              + "matters. Once they are close enough the mistakes fall away, in a few "
              + "hundred steps for seeds 11 and 15 and in stages over about four thousand for seed 0."
            : "Here both first-layer units are switched off for every input from early on, so no gradient "
              + "reaches them and 24 of the 25 weights stop moving; only the output bias still drifts. The network says every cell dies forever, wrong on "
              + "140 of the 512. Both failed seeds here end this way."}
        </p>
      </Pane>
    </Figure>
  );
}
