"use client";

import { useMemo, useState } from "react";
import { Figure, Pane, Readout, Seg, figStyles as s } from "@/components/figure/figure";
import { useTween, useTweenAll } from "@/components/figure/motion";
import { gauss, makePool, r2, replay, rng, shuffle, topDecile } from "./sim";

const W = 330;
const H = 220;
const SEEDS = [3, 17, 29, 41, 53, 67];

// What the real replay measured, in top-decile compounds per 40 picks (864 paired cases per arm for the
// exact-value runs, 576 for the noise runs). "—" marks a cell that was not run.
const MEASURED: Record<string, string> = {
  "random-12-0": "+0.29",
  "random-50-0": "+2.35",
  "random-150-0": "+2.80",
  "random-50-0.29": "+1.62",
  "random-150-0.29": "+1.83",
  "random-50-0.68": "−0.37",
  "random-150-0.68": "−0.99",
  "disjoint-12-0": "+0.23",
  "disjoint-50-0": "+1.15",
  "disjoint-150-0": "+1.61",
  "disjoint-50-0.29": "+0.69",
  "disjoint-150-0.29": "+1.04",
  "disjoint-50-0.68": "−0.67",
  "disjoint-150-0.68": "−1.88",
};

export function EvidenceFigure() {
  const [supply, setSupply] = useState(150);
  const [noise, setNoise] = useState(0.68);
  const [regime, setRegime] = useState<"random" | "disjoint">("random");

  const sim = useMemo(() => {
    let base = 0, withEv = 0;
    let donorPts: { true: number; reported: number }[] = [];
    for (const seed of SEEDS) {
      const { pool } = makePool({ seed, n: 400, p: 48, active: 6, density: 0.18, noise: 0.3, scaffolds: 4, amp: 0.8 });
      const r = rng(seed + 1000);
      // withhold the donors before the campaign starts, exactly as the real study does
      const donorIdx =
        regime === "disjoint"
          ? pool.map((c, i) => [c, i] as const).filter(([c]) => c.scaffold >= 2).map(([, i]) => i)
          : shuffle([...pool.keys()], r);
      const donors = donorIdx.slice(0, supply);
      const donorSet = new Set(donors);
      const task = pool.filter((c, i) => !donorSet.has(i) && (regime !== "disjoint" || c.scaffold < 2));
      const hitSet = topDecile(task);
      const start = shuffle([...task.keys()], r).slice(0, 32);
      const extraX = donors.map(i => pool[i].x);
      const extraY = donors.map(i => pool[i].y + gauss(r) * noise);
      if (seed === SEEDS[0]) {
        donorPts = donors.slice(0, 60).map((i, k) => ({ true: pool[i].y, reported: extraY[k] }));
      }
      const a = replay({ pool: task, hitSet, start, policy: "greedy", rounds: 5, batch: 8, alpha: 10, seed });
      const b = replay({ pool: task, hitSet, start, policy: "greedy", rounds: 5, batch: 8, alpha: 10, seed, extraX, extraY });
      base += a.total / SEEDS.length;
      withEv += b.total / SEEDS.length;
    }
    return { base, withEv, diff: withEv - base, donorPts };
  }, [supply, noise, regime]);

  const measured = MEASURED[`${regime}-${supply}-${noise}`] ?? "not run";
  // plotting range taken from the rows themselves, so nothing falls outside the panel
  const vals = sim.donorPts.flatMap(d => [d.true, d.reported]);
  const lo = Math.floor(Math.min(...vals, 5) * 2) / 2;
  const hi = Math.ceil(Math.max(...vals, 7) * 2) / 2;
  const pos = (v: number) => r2(((v - lo) / (hi - lo)) * (W - 30) + 15);

  // the reported values slide when the noise changes; adding rows settles at once,
  // because the list is a different length and there is nothing to slide from
  const reportedY = useMemo(
    () => sim.donorPts.map(d => r2(H - 20 - ((d.reported - lo) / (hi - lo)) * (H - 40))),
    [sim, lo, hi],
  );
  const reportedShown = useTweenAll(reportedY, 420);
  const baseShown = useTween(sim.base, 480);
  const withEvShown = useTween(sim.withEv, 480);
  const diffShown = useTween(sim.diff, 480);

  return (
    <Figure
      n={4}
      title="Adding published measurements to the training set"
      controls={
        <>
          <Seg
            label="Structures supplied"
            value={supply}
            onChange={setSupply}
            options={[12, 50, 150].map(v => ({ value: v, label: String(v) }))}
          />
          <Seg
            label="Precision"
            value={noise}
            onChange={setNoise}
            options={[
              { value: 0, label: "exact" },
              { value: 0.29, label: "same lab" },
              { value: 0.68, label: "cross-source" },
            ]}
          />
          <Seg
            label="Donors"
            value={regime}
            onChange={setRegime}
            options={[
              { value: "random" as const, label: "random" },
              { value: "disjoint" as const, label: "scaffold-disjoint" },
            ]}
          />
        </>
      }
      setup={
        <>
          <p>
            External measurements are appended as extra training rows to every fit in the replay. Supply is a
            controlled variable: a set of compounds is withheld from the task before it starts and handed back
            as evidence, so the rows are guaranteed to be outside the pool. Scaffold-disjoint donors share no
            ring-system core with any compound in the task.
          </p>
          <p>
            Precision is Gaussian noise added to the donor values: 0.29 log units is roughly what repeat
            measurements inside one lab disagree by, 0.68 is what the same compound&rsquo;s potency disagrees by
            across ChEMBL sources (Kalliokoski et al., 2013). The browser version averages four seeds on a toy
            pool; the real study ran 864 paired cases per arm across nine targets.
          </p>
        </>
      }
      caption={
        <>
          Left: each donor row as the model receives it, its reported value against its true one. At
          cross-source precision the rows no longer sit on the diagonal, and ridge has no way to know which
          ones to trust: every row enters the loss with the same weight. Right: what that does to the picks,
          simulated here and measured in the real replay.
        </>
      }
    >
      <Pane label="Donor rows, reported against true">
        <svg className={s.chart} viewBox={`0 0 ${W} ${H}`} role="img" aria-label="donor values">
          <line className={s.axis} x1={15} y1={H - 20} x2={W - 15} y2={H - 20} />
          <line className={s.axis} x1={15} y1={20} x2={15} y2={H - 20} />
          {sim.donorPts.map((d, i) => {
            const x = pos(d.true);
            const y = r2(reportedShown[i] ?? reportedY[i]);
            const yTrue = r2(H - 20 - ((d.true - lo) / (hi - lo)) * (H - 40));
            return (
              <g key={i} className={s.pop}>
                <line x1={x} y1={yTrue} x2={x} y2={y} stroke="var(--warm)" strokeWidth={0.8} opacity={0.5} />
                <circle cx={x} cy={y} r={2.2} fill="var(--warm)" />
                <circle cx={x} cy={yTrue} r={1.2} fill="var(--muted)" />
              </g>
            );
          })}
          <line
            x1={pos(lo)}
            y1={H - 20}
            x2={pos(hi)}
            y2={20}
            stroke="var(--rule)"
            strokeWidth={1}
            strokeDasharray="4 4"
          />
          <text className={s.tick} x={W - 70} y={H - 6}>true value →</text>
        </svg>
        <div className={s.stats}>
          <Readout label="rows appended" value={supply} />
          <Readout label="noise" value={noise ? `${noise} log units` : "none"} />
        </div>
      </Pane>

      <Pane label="Top-decile compounds per 40 picks">
        <div className={s.stats} style={{ marginBottom: "0.8rem" }}>
          <Readout label="campaign only" value={baseShown.toFixed(2)} />
          <Readout label="with the extra rows" value={withEvShown.toFixed(2)} />
          <Readout
            label="difference"
            value={`${diffShown >= 0 ? "+" : "−"}${Math.abs(diffShown).toFixed(2)}`}
          />
        </div>
        <table className={s.table}>
          <thead>
            <tr>
              <th>measured in the real replay</th>
              <th>exact</th>
              <th>same lab</th>
              <th>cross-source</th>
            </tr>
          </thead>
          <tbody>
            {([12, 50, 150] as const).map(sup => (
              <tr key={sup} className={sup === supply ? s.on : undefined}>
                <td>{sup} structures, {regime === "random" ? "random" : "scaffold-disjoint"}</td>
                {[0, 0.29, 0.68].map(nz => (
                  <td key={nz} style={nz === noise && sup === supply ? { color: "var(--warm)" } : undefined}>
                    {MEASURED[`${regime}-${sup}-${nz}`] ?? "—"}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
        <p className={s.note}>
          Selected cell: <b>{measured}</b>
          {" top-decile compounds per 40 picks against the campaign-only baseline. Pooled over 576 cases the "}
          {"exact arm is +1.98, same-lab +1.30 and cross-source "}
          <b>{"\u22120.98"}</b>
          {" (p = 0.0001). Shuffling the donors\u2019 values among their structures costs 8.54, which is the "}
          {"same mechanism at its limit."}
        </p>
      </Pane>
    </Figure>
  );
}
