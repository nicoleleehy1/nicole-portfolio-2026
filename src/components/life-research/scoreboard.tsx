"use client";

import { useMemo, useState } from "react";
import { Figure, Pane, Seg, figStyles as s } from "@/components/figure/figure";
import { useTweenAll } from "@/components/figure/motion";
import l from "./life.module.css";

// The headline number of every test in the post, each as a share, with what chance or the
// comparison would give, so they can be read on one scale.
type Score = { group: string; test: string; detail: string; value: number; shown: string; chance?: number; anchor: string };

const SCORES: Score[] = [
  { group: "learning the rule", test: "25-weight relu network finds Life", detail: "16 seeds", value: 3 / 16, shown: "3/16", anchor: "fig-odds" },
  { group: "learning the rule", test: "the same with a learnable polynomial activation", detail: "16 seeds; the paper reports 16/16", value: 15 / 16, shown: "15/16", anchor: "fig-odds" },
  { group: "learning the rule", test: "205-weight network finds Life", detail: "16 seeds", value: 1, shown: "16/16", anchor: "fig-odds" },
  { group: "what it learned", test: "25-weight networks that are pure counters", detail: "every unit's layout spread under 0.05", value: 1, shown: "3/3", anchor: "fig-512" },
  { group: "what it learned", test: "wider networks that are pure counters", detail: "m = 2 to 6", value: 0, shown: "0/46", anchor: "fig-512" },
  { group: "what it learned", test: "wider networks that survive the count-only swap", detail: "all 512 decisions kept", value: 31 / 46, shown: "31/46", anchor: "fig-512" },
  { group: "what it learned", test: "exact runs where a clean counter came first", detail: "m = 3, checkpoints every 250 steps", value: 6 / 7, shown: "6/7", anchor: "fig-forming" },
  { group: "what it learned", test: "Life's frozen counter learns HighLife's new births", detail: "8 runs at m = 4", value: 1 / 8, shown: "1/8", anchor: "fig-highlife" },
  { group: "predicting the fate", test: "fate of a board, all densities", detail: "network accuracy; coin 0.50", value: 0.907, shown: "0.907", chance: 0.5, anchor: "fig-fate" },
  { group: "predicting the fate", test: "fate of a board, density 0.25–0.45", detail: "network accuracy; coin 0.58", value: 0.421, shown: "0.421", chance: 0.579, anchor: "fig-fate" },
  { group: "predicting the fate", test: "the two long-lived r-pentomino variants", detail: "the network calls every variant short-lived", value: 0, shown: "0/2", anchor: "fig-fate" },
  { group: "predicting the fate", test: "same-density pairs, route 4 predictor", detail: "2,618 held-out pairs; coin 0.50", value: 0.506, shown: "0.506", chance: 0.5, anchor: "fig-fate" },
  { group: "predicting the fate", test: "same-density pairs, best new model", detail: "also predicts future boards; hand features trained on pairs 0.560", value: 0.566, shown: "0.566", chance: 0.5, anchor: "fig-fate" },
  { group: "reading the weights", test: "Haiku names the rule, 305 weights", detail: "6 rules, chance 1/6", value: 1, shown: "6/6", chance: 1 / 6, anchor: "fig-ladder" },
  { group: "reading the weights", test: "Haiku names the rule, 2,753 weights", detail: "all six out of tokens", value: 0, shown: "0/6", chance: 1 / 6, anchor: "fig-ladder" },
  { group: "reading the weights", test: "Haiku names the rule, 17,425 weights", detail: "answers early and guesses", value: 1 / 6, shown: "1/6", chance: 1 / 6, anchor: "fig-ladder" },
  { group: "reading the weights", test: "Fable names the rule, 2,753 weights", detail: "3 cases, all out of tokens", value: 0, shown: "0/3", chance: 1 / 6, anchor: "fig-ladder" },
  { group: "reading the weights", test: "Astra names the rule, 2,753 weights", detail: "reports using Python it wasn't given", value: 1, shown: "3/3", chance: 1 / 6, anchor: "fig-ladder" },
];

const GROUPS = ["all", ...new Set(SCORES.map(x => x.group))];

export function Scoreboard() {
  const [group, setGroup] = useState("all");
  const [grown, setGrown] = useState(true);
  const rows = useMemo(() => SCORES.filter(x => group === "all" || x.group === group), [group]);
  const target = useMemo(() => rows.map(x => (grown ? x.value : 0)), [rows, grown]);
  const vals = useTweenAll(target, 800);
  const jump = (id: string) => document.getElementById(id)?.scrollIntoView({ behavior: "smooth", block: "start" });

  return (
    <Figure
      n={9}
      onFirstView={() => { setGrown(false); requestAnimationFrame(() => setGrown(true)); }}
      title="Every test in this post, on one scale"
      controls={<Seg label="Part" value={group} onChange={setGroup} options={GROUPS.map(g => ({ value: g, label: g }))} />}
      caption={
        <>
          {"Each bar is a test's headline result as a share; the thin line, where there is one, is chance or the "}
          {"coin. Click a row to jump to its figure."}
        </>
      }
    >
      <Pane wide label="Results">
        <div>
          {rows.map((x, i) => {
            const head = i === 0 || rows[i - 1].group !== x.group;
            return (
              <div key={x.test}>
                {head && group === "all" && <p className={l.scoreGroup}>{x.group}</p>}
                <button type="button" className={l.score} onClick={() => jump(x.anchor)}>
                  <span>
                    {x.test}
                    <small>{x.detail}</small>
                  </span>
                  <span className={l.scoreBar}>
                    <i style={{ width: `${Math.round((vals[i] ?? 0) * 1000) / 10}%`, background: x.value >= (x.chance ?? 0.5) ? "var(--accent)" : "var(--ink-strong)" }} />
                    {x.chance !== undefined && <u style={{ left: `${Math.round(x.chance * 1000) / 10}%` }} />}
                  </span>
                  <b>{x.shown}</b>
                </button>
              </div>
            );
          })}
        </div>
        <p className={s.note}>
          {"Teal when the result is above chance or above half, white when it isn't. The fate rows are "}
          {"accuracies on balanced or near-balanced sets; the rest are counts of runs or networks."}
        </p>
      </Pane>
    </Figure>
  );
}
