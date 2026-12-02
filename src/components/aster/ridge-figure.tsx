"use client";

import { useEffect, useMemo, useState } from "react";
import { Btn, Figure, Pane, Readout, Seg, figStyles as s } from "@/components/figure/figure";
import { useTween, useTweenAll } from "@/components/figure/motion";
import { fitRidge, gauss, mae, predict, rng } from "./sim";

const P = 64;                 // substructure bits
const ALPHAS = Array.from({ length: 41 }, (_, i) => 10 ** (-2 + (i * 5) / 40)); // 0.01 → 1000
const W = 320;
const H = 150;
// Coordinates are rounded before they reach the markup: the solve can differ in its last bits
// between the server's JavaScript engine and the browser's, which React would see as a mismatch.
const r2 = (v: number) => Math.round(v * 100) / 100;

function dataset(n: number, seed = 7) {
  const r = rng(seed);
  const truth = new Float64Array(P);
  for (let k = 0; k < 6; k++) truth[Math.floor(r() * P)] = (r() * 2 - 1) * 1.4;
  const draw = (count: number) =>
    Array.from({ length: count }, () => {
      const x = new Float64Array(P);
      for (let j = 0; j < P; j++) if (r() < 0.22) x[j] = 1;
      let y = 6.4;
      for (let j = 0; j < P; j++) if (x[j]) y += truth[j];
      return { x, y: y + gauss(r) * 0.6 };
    });
  return { truth, train: draw(n), audit: draw(250) };
}

export function RidgeFigure() {
  const [n, setN] = useState(32);
  const [ai, setAi] = useState(26);
  const [playing, setPlaying] = useState(false);

  const data = useMemo(() => dataset(n), [n]);
  const curves = useMemo(() => {
    return ALPHAS.map(alpha => {
      const m = fitRidge(data.train.map(d => d.x), data.train.map(d => d.y), alpha);
      const tr = mae(data.train.map(d => predict(m, d.x)), data.train.map(d => d.y));
      const au = mae(data.audit.map(d => predict(m, d.x)), data.audit.map(d => d.y));
      return { alpha, tr, au, w: m.w };
    });
  }, [data]);

  useEffect(() => {
    if (!playing) return;
    const id = setInterval(() => setAi(v => (v + 1) % ALPHAS.length), 110);
    return () => clearInterval(id);
  }, [playing]);

  const cur = curves[ai];
  const best = curves.reduce((a, b) => (b.au < a.au ? b : a));
  const top = r2(Math.min(3.2, Math.max(...curves.map(c => c.au)) * 1.12));
  const scale = Math.max(...curves.map(c => Math.max(...[...c.w].map(Math.abs))), 1.6);
  const wmax = r2(Math.max(scale, ...[...data.truth].map(Math.abs)));
  const path = (key: "tr" | "au") => {
    const pts = curves.map((c, i) => ({
      x: r2((i / (ALPHAS.length - 1)) * W),
      y: r2(H - (Math.min(c[key], top) / top) * H),
    }));
    const d = pts.map((q, i) => `${i ? "L" : "M"}${q.x},${q.y}`).join(" ");
    // the exact polyline length, so the draw-in animation starts fully hidden
    let len = 0;
    for (let i = 1; i < pts.length; i++) {
      len += Math.hypot(pts[i].x - pts[i - 1].x, pts[i].y - pts[i - 1].y);
    }
    return { d, len: r2(len) };
  };

  // the fitted weights morph as the penalty moves rather than snapping; short,
  // because holding Play steps the penalty every 110ms
  const wShown = useTweenAll([...cur.w], 150);
  const markX = useTween(r2((ai / (ALPHAS.length - 1)) * W), 150);
  const markY = useTween(r2(H - (Math.min(cur.au, top) / top) * H), 150);
  const au = path("au");
  const tr = path("tr");

  return (
    <Figure
      n={3}
      onFirstView={() => setPlaying(true)}
      title="What the penalty does to the weights"
      controls={
        <>
          <Seg
            label="Measured compounds"
            value={n}
            onChange={setN}
            options={[16, 32, 64].map(v => ({ value: v, label: String(v) }))}
          />
          <Btn onClick={() => setPlaying(p => !p)}>{playing ? "Pause" : "Sweep λ"}</Btn>
        </>
      }
      setup={
        <>
          <p>
            64 substructure bits, <code>n</code> measured compounds, and a held-out audit set of 250 that the
            model never sees. Six of the 48 bits really move the activity; the rest are noise. Ridge minimises{" "}
            <code>Σ(y − w·x)² + λ‖w‖²</code>, so λ is how hard every weight is pulled toward zero.
          </p>
          <p>
            Aster&rsquo;s default is 2,048 bits, 32 to 104 labels and <code>alpha = 10</code>. The regime here is
            the same one: far more features than labels, so least squares on its own has infinitely many exact
            solutions and the penalty is what picks one.
          </p>
        </>
      }
      caption={
        <>
          Left: the fitted weight on each bit (filled) against the weight that actually generated the data
          (outline). Right: error on the measured compounds (dashed) and on the held-out set (solid) as λ
          moves. The best held-out error here is at λ ≈ {best.alpha.toFixed(best.alpha < 1 ? 2 : 0)}, never at
          zero.
        </>
      }
    >
      <Pane label="One weight per substructure bit">
        <svg className={s.chart} viewBox={`0 0 ${W} ${H}`} role="img" aria-label="fitted weights">
          <line className={s.axis} x1={0} y1={H / 2} x2={W} y2={H / 2} />
          {[...data.truth].map((t, j) => {
            const x = (j / P) * W;
            const bw = W / P - 1.5;
            const hT = r2((Math.abs(t) / wmax) * (H / 2 - 4));
            const wj = wShown[j] ?? cur.w[j];
            const hF = r2((Math.abs(wj) / wmax) * (H / 2 - 4));
            return (
              <g key={j}>
                {t !== 0 && (
                  <rect
                    x={x}
                    y={t > 0 ? H / 2 - hT : H / 2}
                    width={bw}
                    height={hT}
                    fill="none"
                    stroke="var(--muted)"
                    strokeWidth={1}
                  />
                )}
                <rect
                  x={x}
                  y={wj > 0 ? H / 2 - hF : H / 2}
                  width={bw}
                  height={Math.max(0.6, hF)}
                  fill={t !== 0 ? "var(--accent)" : "var(--warm)"}
                  opacity={t !== 0 ? 0.95 : 0.65}
                />
              </g>
            );
          })}
        </svg>
        <div className={s.legend}>
          <span><i style={{ border: "1px solid var(--muted)" }} />the weight that generated the data</span>
          <span><i style={{ background: "var(--accent)" }} />fitted, on a bit that matters</span>
          <span><i style={{ background: "var(--warm)", opacity: 0.65 }} />fitted, on a bit that does not</span>
        </div>
      </Pane>

      <Pane label="Error as the penalty changes">
        <svg className={s.chart} viewBox={`0 0 ${W} ${H + 16}`} role="img" aria-label="error against lambda">
          <line className={s.axis} x1={0} y1={H} x2={W} y2={H} />
          <path
            key={`au${n}`}
            className={s.draw}
            style={{ "--len": au.len } as React.CSSProperties}
            d={au.d}
            fill="none"
            stroke="var(--accent)"
            strokeWidth={1.6}
          />
          <path key={`tr${n}`} d={tr.d} fill="none" stroke="var(--muted)" strokeWidth={1.2} strokeDasharray="3 3" />
          <line
            className={s.axis}
            x1={r2(markX)}
            y1={0}
            x2={r2(markX)}
            y2={H}
            stroke="var(--warm)"
          />
          <circle
            cx={r2(markX)}
            cy={r2(markY)}
            r={3}
            fill="var(--warm)"
          />
          <text className={s.tick} x={0} y={H + 12}>λ 0.01</text>
          <text className={s.tick} x={W / 2 - 10} y={H + 12}>10</text>
          <text className={s.tick} x={W - 26} y={H + 12}>1000</text>
        </svg>
        <div className={s.sliderRow} style={{ marginTop: "0.6rem" }}>
          <span className={s.groupLabel}>λ</span>
          <input
            className={s.slider}
            type="range"
            min={0}
            max={ALPHAS.length - 1}
            value={ai}
            onChange={e => { setPlaying(false); setAi(Number(e.target.value)); }}
            aria-label="ridge penalty"
          />
          <Readout label="" value={cur.alpha < 1 ? cur.alpha.toFixed(2) : cur.alpha.toFixed(0)} />
        </div>
        <div className={s.stats}>
          <Readout label="error on the measured compounds" value={cur.tr.toFixed(3)} />
          <Readout label="held-out error" value={cur.au.toFixed(3)} />
        </div>
        <p className={s.note}>
          {"Push λ toward zero and the dashed line drops to almost nothing while the solid one climbs: with "}
          {`${n} labels and 64 features the model can fit its own labels exactly, and it does that by putting `}
          {"weight on bits that mean nothing."}
        </p>
      </Pane>
    </Figure>
  );
}
