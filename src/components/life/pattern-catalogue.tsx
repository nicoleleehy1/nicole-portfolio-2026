"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Figure, Pane, Readout, figStyles as s } from "@/components/figure/figure";
import { GROUPS, PATTERNS, measure, popSeries, seedGrid, stepGrid, type Pattern } from "./patterns";

// Small patterns get a small grid so they are easy to see; the ones that keep growing get room.
const gridFor = (p: Pattern) => (p.group === "long-running starts" || p.group === "guns" ? 96 : 24);
const CAP = 400;      // how far the measurement runs before it gives up
const SERIES = 300;   // generations in the population line
const RATE = 10;      // generations a second

// A small preview of the pattern's starting shape, for the row it sits on.
function Thumb({ pattern }: { pattern: Pattern }) {
  const h = Math.max(...pattern.cells.map(p => p[0])) + 1;
  const w = Math.max(...pattern.cells.map(p => p[1])) + 1;
  const side = Math.max(h, w);
  return (
    <svg className={s.thumb} viewBox={`-0.5 -0.5 ${side + 1} ${side + 1}`} aria-hidden>
      {pattern.cells.map(([r, c], i) => (
        <rect key={i} x={c + (side - w) / 2} y={r + (side - h) / 2} width={0.9} height={0.9} fill="currentColor" />
      ))}
    </svg>
  );
}

function verdict(p: Pattern, m: ReturnType<typeof measure>) {
  if (m.died !== undefined) return `dies out at generation ${m.died}`;
  if (m.capped) return `still going after ${CAP} generations`;
  const moved = m.dr !== 0 || m.dc !== 0;
  if (m.period === 1 && !moved) return "never changes again";
  if (!moved) return `repeats every ${m.period} generations`;
  const dir = m.dr !== 0 && m.dc !== 0 ? "diagonally" : "in a straight line";
  const dist = Math.max(Math.abs(m.dr), Math.abs(m.dc));
  return `moves ${dist} ${dist === 1 ? "cell" : "cells"} ${dir} every ${m.period} generations`;
}

export function PatternCatalogue({ n = 1 }: { n?: number }) {
  const [sel, setSel] = useState(9); // opens on the glider
  const [playing, setPlaying] = useState(true);
  const [gen, setGen] = useState(0);
  const [pop, setPop] = useState(0);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const cellsRef = useRef<Uint8Array>(new Uint8Array(0));

  const pattern = PATTERNS[sel];
  const size = gridFor(pattern);
  const m = useMemo(() => measure(pattern, gridFor(pattern), CAP), [pattern]);
  const pops = useMemo(() => popSeries(pattern, gridFor(pattern), SERIES), [pattern]);

  const draw = () => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;
    const glow = getComputedStyle(canvas).getPropertyValue("--glow").trim();
    const cell = canvas.width / size;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = `rgba(${glow}, 0.06)`;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    const cells = cellsRef.current;
    ctx.fillStyle = `rgba(${glow}, 0.95)`;
    for (let i = 0; i < cells.length; i++) {
      if (!cells[i]) continue;
      ctx.fillRect((i % size) * cell, Math.floor(i / size) * cell, Math.max(1, cell - 0.6), Math.max(1, cell - 0.6));
    }
  };

  const load = (p: Pattern) => {
    cellsRef.current = seedGrid(p, gridFor(p));
    setGen(0);
    setPop(p.cells.length);
    draw();
  };

  // size the canvas to its box, redraw when the theme flips, and start on the chosen pattern
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ro = new ResizeObserver(() => {
      const dpr = window.devicePixelRatio || 1;
      canvas.width = Math.round(canvas.clientWidth * dpr);
      canvas.height = Math.round(canvas.clientWidth * dpr);
      draw();
    });
    ro.observe(canvas);
    const mo = new MutationObserver(() => draw());
    mo.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
    load(PATTERNS[sel]);
    return () => { ro.disconnect(); mo.disconnect(); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sel]);

  useEffect(() => {
    if (!playing) return;
    const id = setInterval(() => {
      const next = stepGrid(cellsRef.current, size);
      cellsRef.current = next;
      let live = 0;
      for (const v of next) live += v;
      setGen(g => g + 1);
      setPop(live);
      draw();
    }, 1000 / RATE);
    return () => clearInterval(id);
    // draw and size follow the selected pattern, which is already in the list
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [playing, sel]);

  const step = () => {
    cellsRef.current = stepGrid(cellsRef.current, size);
    let live = 0;
    for (const v of cellsRef.current) live += v;
    setGen(g => g + 1);
    setPop(live);
    draw();
  };

  // a little headroom, so a pattern whose population never changes still reads as a flat line
  const maxPop = Math.max(...pops, 1) * 1.15;
  const spark = pops
    .map((v, i) => `${i ? "L" : "M"}${Math.round((i / Math.max(1, pops.length - 1)) * 300)},${Math.round(40 - (v / maxPop) * 38)}`)
    .join(" ");

  return (
    <Figure
      n={n}
      title="every shape a soup leaves behind"
      wideLeft
      controls={
        <>
          <button type="button" className={s.btn} onClick={() => setPlaying(p => !p)}>
            {playing ? "pause" : "play"}
          </button>
          <button type="button" className={s.btn} onClick={() => { setPlaying(false); step(); }}>
            step
          </button>
          <button type="button" className={s.btn} onClick={() => load(pattern)}>
            reset
          </button>
        </>
      }
      setup={
        <>
          <p>
            four rules, applied to every cell at once: a live cell with two or three live neighbours survives,
            any other live cell dies, and a dead cell with exactly three live neighbours is born. nothing else
            is in the simulation, and none of the behaviour below is written anywhere in it.
          </p>
          <p>
            each pattern runs here on a grid that wraps at the edges, 24 × 24 for the small ones and 96 × 96 for the ones that keep growing, so something leaving the right
            side comes back on the left. the figure works out what it does by storing the shape at every
            generation with its position taken out, and watching for the first shape it has already been in: if
            it comes back in the same place it is an oscillator, if it comes back displaced it is a spaceship,
            and if it never comes back within {CAP} generations it is still working. the line under each run is
            its population. the &ldquo;on an unbounded plane&rdquo; numbers come from the lifewiki censuses, not
            from this grid.
          </p>
        </>
      }
      caption={
        <>
          every tile is a pattern people have named, grouped by what it does. pick one to run it and watch what
          the rules make of it: whether it holds still, comes back to itself, walks across the grid, or keeps
          burning. the wrapping edges mean the long-running starts eventually run into their own debris, which
          is why their numbers here are not the textbook ones.
        </>
      }
    >
      <Pane label="the catalogue">
        {GROUPS.map(group => (
          <div key={group}>
            <p className={s.groupHead}>{group}</p>
            <div className={s.cardGrid}>
              {PATTERNS.map((p, i) => [p, i] as const)
                .filter(([p]) => p.group === group)
                .map(([p, i]) => (
                  <button
                    key={p.id}
                    type="button"
                    className={`${s.card}${i === sel ? ` ${s.on}` : ""}`}
                    onClick={() => { setSel(i); setPlaying(true); }}
                    aria-pressed={i === sel}
                    title={p.note}
                  >
                    <span className={s.cardNum}>{i + 1}</span>
                    <Thumb pattern={p} />
                    <span className={s.cardName}>{p.name}</span>
                    <span className={s.cardCells}>{p.cells.length} cells</span>
                  </button>
                ))}
            </div>
          </div>
        ))}
      </Pane>

      <Pane label={`${sel + 1} · ${pattern.name}`}>
        <div>
          <div>
            <canvas ref={canvasRef} className={s.lifeCanvas} style={{ aspectRatio: "1 / 1" }} aria-label={`${pattern.name} running`} />
            <div className={s.stats}>
              <Readout label="gen" value={String(gen).padStart(4, "0")} />
              <Readout label="pop" value={String(pop).padStart(3, "0")} />
              <Readout label="grid" value={`${size}×${size} wrapping`} />
            </div>
          </div>

          <div>
            <p className={s.runNote}>{pattern.note}</p>

            <p className={s.paneLabel} style={{ marginTop: "1.2rem" }}>population, first {pops.length} generations</p>
            <svg className={s.chart} viewBox="0 0 300 40" preserveAspectRatio="none" style={{ height: "3rem" }} aria-hidden>
              <line x1={0} y1={40} x2={300} y2={40} stroke="var(--rule)" strokeWidth={1} vectorEffect="non-scaling-stroke" />
              <path d={spark} fill="none" stroke="var(--accent)" strokeWidth={1.2} vectorEffect="non-scaling-stroke" />
            </svg>
            <p className={s.sparkFoot}>
              <span>0</span>
              <span>{Math.max(...pops)} cells at its peak</span>
            </p>

            <p className={s.note}>
              {"measured on this grid: "}
              <b>{verdict(pattern, m)}</b>
              {m.settledAt ? `, from generation ${m.settledAt}.` : "."}
            </p>
            <p className={s.note} style={{ marginTop: "0.5rem" }}>
              {"on an unbounded plane: "}
              {pattern.known}
              {pattern.found ? ` found by ${pattern.found}.` : ""}
            </p>
          </div>
        </div>
      </Pane>
    </Figure>
  );
}
