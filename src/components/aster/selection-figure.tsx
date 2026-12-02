"use client";

import { useEffect, useMemo, useState } from "react";
import { Btn, Figure, Pane, Readout, Seg, figStyles as s } from "@/components/figure/figure";
import { usePulse, useTween, useTweenAll } from "@/components/figure/motion";
import { makePool, r2, replay, rng, shuffle, topDecile, type Policy } from "./sim";

const ROUNDS = 5;
const BATCH = 8;
const POLICIES: { value: Policy; label: string }[] = [
  { value: "greedy", label: "greedy" },
  { value: "explore", label: "uncertainty" },
  { value: "diverse", label: "diverse" },
  { value: "random", label: "random" },
];
const W = 330;
const H = 250;

export function SelectionFigure() {
  const [seed, setSeed] = useState(11);
  const [policy, setPolicy] = useState<Policy>("greedy");
  const [round, setRound] = useState(ROUNDS);
  const [playing, setPlaying] = useState(false);

  const sim = useMemo(() => {
    const { pool } = makePool({ seed, n: 240, p: 48, active: 6, density: 0.18, noise: 0.3 });
    const hitSet = topDecile(pool);
    const r = rng(seed * 31 + 5);
    const start = shuffle([...pool.keys()], r).slice(0, 32);

    // two fixed projections of the bit vectors, so chemically similar compounds sit near each other
    const p = pool[0].x.length;
    const pr = rng(seed + 99);
    const ax = Array.from({ length: p }, () => pr() * 2 - 1);
    const ay = Array.from({ length: p }, () => pr() * 2 - 1);
    const pts = pool.map(c => {
      let x = 0, y = 0;
      for (let j = 0; j < p; j++) if (c.x[j]) { x += ax[j]; y += ay[j]; }
      return { x, y };
    });
    const xs = pts.map(q => q.x), ys = pts.map(q => q.y);
    const nx = (v: number) => 16 + ((v - Math.min(...xs)) / (Math.max(...xs) - Math.min(...xs))) * (W - 32);
    const ny = (v: number) => H - 16 - ((v - Math.min(...ys)) / (Math.max(...ys) - Math.min(...ys))) * (H - 32);
    const xy = pts.map(q => ({ x: r2(nx(q.x)), y: r2(ny(q.y)) }));

    const arms = Object.fromEntries(
      POLICIES.map(p2 => [
        p2.value,
        replay({ pool, hitSet, start, policy: p2.value, rounds: ROUNDS, batch: BATCH, alpha: 10, seed: seed * 7 + 1 }),
      ]),
    ) as Record<Policy, ReturnType<typeof replay>>;

    return { pool, hitSet, start, xy, arms };
  }, [seed]);

  useEffect(() => {
    if (!playing) return;
    const id = setInterval(() => {
      setRound(v => {
        if (v >= ROUNDS) { setPlaying(false); return v; }
        return v + 1;
      });
    }, 900);
    return () => clearInterval(id);
  }, [playing]);

  const arm = sim.arms[policy];
  const picked = arm.rounds
    .slice(0, round)
    .flatMap((r, i) => r.picks.map((p, k) => ({ i: p, round: i + 1, k })));
  const pickedSet = new Map(picked.map(p => [p.i, p]));
  const found = arm.rounds.slice(0, round).reduce((a, r) => a + r.hits, 0);
  const maxTotal = Math.max(...POLICIES.map(p => sim.arms[p.value].total));

  // the counter counts up, and the final-score bars grow when the campaign changes
  const foundShown = Math.round(useTween(found, 520));
  const totals = useMemo(() => POLICIES.map(p => sim.arms[p.value].total), [sim]);
  const totalsShown = useTweenAll(totals, 560);
  // a kick on the whole pool each time a round lands
  usePulse(round);

  return (
    <Figure
      n={1}
      onFirstView={() => { setRound(0); setPlaying(true); }}
      title="Five rounds of picking eight compounds"
      controls={
        <>
          <Seg label="Rule" value={policy} onChange={setPolicy} options={POLICIES} />
          <Btn onClick={() => { setRound(0); setPlaying(true); }}>{playing ? "Running" : "Replay"}</Btn>
          <Btn onClick={() => { setPlaying(false); setRound(r => Math.min(ROUNDS, r + 1)); }} disabled={round >= ROUNDS}>
            Next round
          </Btn>
          <Btn onClick={() => { setPlaying(false); setRound(ROUNDS); setSeed(v => v + 1); }}>New campaign</Btn>
        </>
      }
      setup={
        <>
          <p>
            A pool of 240 compounds, each a sparse bit vector, with activity driven by six of the bits plus
            measurement noise. 32 are measured at the start. Each round fits ridge on everything measured so
            far, scores the rest, takes eight, and reveals their values: 40 oracle calls in all.
          </p>
          <p>
            <b>greedy</b> takes the eight highest predictions. <b>uncertainty</b> adds half a standard deviation
            of the spread across eight bootstrap fits. <b>diverse</b> is greedy but skips a candidate whose
            Tanimoto similarity to one already in the batch is above 0.7. <b>random</b> ignores the model. The
            score is how many of the pool&rsquo;s true top decile end up in the 40 picks; the cutoff is only
            computed after the replay ends.
          </p>
        </>
      }
      caption={
        <>
          Each dot is a compound, placed by two projections of its bits, so neighbours are chemically
          similar. Rings mark the pool&rsquo;s true top decile, which the model cannot see. Watch where each
          rule spends its 40 measurements, and how little random picking turns up.
        </>
      }
    >
      <Pane label="The pool, and where the budget went">
        <svg className={s.chart} viewBox={`0 0 ${W} ${H}`} role="img" aria-label="pool of candidate compounds">
          {sim.xy.map((q, i) => {
            const hit = sim.hitSet.has(i);
            const pr = pickedSet.get(i);
            const init = sim.start.includes(i);
            if (pr) {
              // the eight picks of the newest round arrive in sequence, each leaving a ring behind
              const fresh = pr.round === round;
              const delay = { animationDelay: `${pr.k * 45}ms` };
              return (
                <g key={`p${i}`}>
                  {fresh && (
                    <circle
                      className={s.flash}
                      style={delay}
                      cx={q.x}
                      cy={q.y}
                      r={6}
                      fill="none"
                      stroke="var(--warm)"
                      strokeWidth={1.2}
                    />
                  )}
                  <circle
                    className={s.pop}
                    style={delay}
                    cx={q.x}
                    cy={q.y}
                    r={4.5}
                    fill="var(--warm)"
                    opacity={0.25 + 0.15 * pr.round}
                  />
                  <circle className={s.pop} style={delay} cx={q.x} cy={q.y} r={2} fill="var(--warm)" />
                  {hit && <circle cx={q.x} cy={q.y} r={6.5} fill="none" stroke="var(--accent)" strokeWidth={1} />}
                </g>
              );
            }
            return (
              <g key={`u${i}`}>
                <circle cx={q.x} cy={q.y} r={init ? 2.4 : 1.6} fill={init ? "var(--muted)" : "var(--rule)"} />
                {hit && <circle cx={q.x} cy={q.y} r={5} fill="none" stroke="var(--accent)" strokeWidth={0.8} opacity={0.7} />}
              </g>
            );
          })}
        </svg>
        <div className={s.legend}>
          <span><i style={{ background: "var(--rule)" }} />untested</span>
          <span><i style={{ background: "var(--muted)" }} />measured at the start</span>
          <span><i style={{ background: "var(--warm)" }} />picked</span>
          <span><i style={{ border: "1px solid var(--accent)", borderRadius: "50%" }} />true top decile</span>
        </div>
      </Pane>

      <Pane label="Top-decile compounds found">
        <div className={s.stats} style={{ marginBottom: "0.9rem" }}>
          <Readout label="round" value={`${round} / ${ROUNDS}`} />
          <Readout label="measurements spent" value={round * BATCH} />
          <Readout label="found" value={`${foundShown} of ${sim.hitSet.size}`} />
        </div>
        <table className={s.table}>
          <thead>
            <tr>
              <th>rule</th>
              <th>this round</th>
              <th>so far</th>
              <th>all 5 rounds</th>
            </tr>
          </thead>
          <tbody>
            {POLICIES.map((p, pi) => {
              const a = sim.arms[p.value];
              const soFar = a.rounds.slice(0, round).reduce((x, r) => x + r.hits, 0);
              return (
                <tr key={p.value} className={p.value === policy ? s.on : undefined}>
                  <td>{p.label}</td>
                  <td>{round ? a.rounds[round - 1].hits : 0}</td>
                  <td>{soFar}</td>
                  <td>
                    <svg viewBox="0 0 100 10" width="70" height="9" style={{ verticalAlign: "-1px" }}>
                      <rect
                        width={r2((totalsShown[pi] / Math.max(1, maxTotal)) * 100)}
                        height="10"
                        fill={p.value === policy ? "var(--warm)" : "var(--rule)"}
                      />
                    </svg>{" "}
                    {a.total}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
        <p className={s.note}>
          {"Every rule that uses the model beats random picking by a wide margin, and which of them comes "}
          {"out ahead moves around from campaign to campaign. That is what the real replays found too: "}
          <b>36.0</b>
          {" top-decile compounds per 40 picks for a model-guided campaign against "}
          <b>8.7</b>
          {" for random, on all ten seeds, and no acquisition rule beat greedy by the +1.0 the gate asked for."}
        </p>
      </Pane>
    </Figure>
  );
}
