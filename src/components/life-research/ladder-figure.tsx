"use client";

import { useState } from "react";
import { Figure, Pane, Readout, Seg, figStyles as s } from "@/components/figure/figure";
import { DATA } from "./data";
import l from "./life.module.css";

type Reply = {
  key: string;
  model: string;
  m: number;
  rule: string;
  outcome: "right" | "wrong" | "timeout";
  tokens: number;
  cap: number;
  cost?: number;
  said?: string | null;
  excerpt?: { head: string; tail: string } | null;
};
type Row = { label: string; sub: string; replies: Reply[] };
const NAME: Record<string, string> = { "haiku-5.5": "Haiku 5.5", "fable-5.2": "Fable 5.2", "gpt-6.2-astra": "GPT-6.2 Astra" };
const NW: Record<number, number> = { 4: 121, ...Object.fromEntries(Object.entries(DATA.nweights).map(([k, v]) => [Number(k), v])) };

type Raw = (typeof DATA.ladder)["haiku-5.5"][number];
const toReply = (model: string) => (r: Raw): Reply => ({
  key: `${model}-${r.id}`,
  model,
  m: r.m,
  rule: r.rule,
  outcome: r.outcome as Reply["outcome"],
  tokens: r.tokens,
  cap: r.cap,
  cost: r.cost,
  said: r.got && r.options ? r.options["ABCDEF".indexOf(r.got)] : null,
  excerpt: r.excerpt,
});

const haiku = DATA.ladder["haiku-5.5"].map(toReply("haiku-5.5"));
const fable = DATA.ladder["fable-5.2"].map(toReply("fable-5.2"));
const astra = DATA.ladder["gpt-6.2-astra"].map(toReply("gpt-6.2-astra"));
const m4: Reply[] = DATA.ladderM4.map(r => ({
  key: `m4-${r.rule}`,
  model: "haiku-5.5",
  m: 4,
  rule: r.rule,
  outcome: r.outcome as Reply["outcome"],
  tokens: r.tokens,
  cap: 64000,
}));

const VIEWS: Record<"size" | "frontier", Row[]> = {
  size: [
    { label: "121 w", sub: "m=4", replies: m4 },
    ...[8, 16, 32, 64, 88].map(m => ({ label: `${NW[m].toLocaleString("en-US")} w`, sub: `m=${m}`, replies: haiku.filter(r => r.m === m) })),
  ],
  frontier: [
    { label: "Astra", sub: "2,753 w", replies: astra },
    { label: "Fable", sub: "2,753 w", replies: fable.filter(r => r.m === 32) },
    { label: "Haiku", sub: "2,753 w", replies: haiku.filter(r => r.m === 32 && ["B3/S23", "B2/S", "B34/S34"].includes(r.rule)) },
    { label: "Fable", sub: "865 w", replies: fable.filter(r => r.m === 16) },
  ],
};
const ALL = [...m4, ...haiku, ...fable, ...astra];
const START = haiku.find(r => r.m === 88 && r.rule === "B3/S12345")?.key ?? haiku[0].key;

export function LadderFigure() {
  const [view, setView] = useState<"size" | "frontier">("size");
  const [sel, setSel] = useState(START);
  const [shown, setShown] = useState(true);
  const r = ALL.find(x => x.key === sel)!;

  return (
    <Figure
      n={8}
      wideLeft
      onFirstView={() => { setShown(false); requestAnimationFrame(() => setShown(true)); }}
      title="Which rule is this? Asked from the weights alone"
      controls={
        <Seg
          label="Compare"
          value={view}
          onChange={setView}
          options={[{ value: "size", label: "Haiku, by network size" }, { value: "frontier", label: "three models, 2,753 weights" }]}
        />
      }
      setup={
        <>
          <p>
            {"Each question gives a model the architecture, the disguised weights to three decimals, and six "}
            {"Life-like rules to choose from (B3/S23, B2/S, B23/S, B34/S34, B3/S12345, B3/S012345678). Chance is "}
            {"1 in 6. Every network is exact on all 512 neighbourhoods after rounding, so the right answer is "}
            {"computed, not judged. Reasoning effort was high for every model, and no tools were offered."}
          </p>
          <p>
            {"A timeout means the answer hit the token cap before giving a letter. The 121-weight row is from the "}
            {"disguised round; the rest are one network per rule per width. Answers are quoted from the saved "}
            {"responses, cut down to their opening and closing lines."}
          </p>
        </>
      }
      caption={
        <>
          {"One square per answer, filled to the share of the token cap it used: teal right, white wrong, "}
          {"hatched out of tokens. Click any square to read what the model said. Haiku is right as long as it can "}
          {"run the network by hand, runs out of room at 2,753 weights, and past that gives up early and guesses, "}
          {"often Life."}
        </>
      }
    >
      <Pane label={view === "size" ? "Haiku 5.5, one network per rule" : "The 2,753-weight networks (and Fable at 865)"}>
        <div className={l.replies}>
          {VIEWS[view].map((row, ri) => (
            <div key={`${view}${ri}`} className={l.replyRow}>
              <span>
                {row.label}
                <br />
                <span style={{ color: "var(--faint)" }}>{row.sub}</span>
              </span>
              <div className={l.squares} style={{ gap: "5px" }}>
                {shown &&
                  row.replies.map((x, i) => (
                    <button
                      key={x.key}
                      type="button"
                      className={`${l.reply} ${l[x.outcome]} ${s.pop}${x.key === sel ? ` ${l.on}` : ""}`}
                      style={{ animationDelay: `${ri * 140 + i * 50}ms` }}
                      onClick={() => setSel(x.key)}
                      aria-label={`${NAME[x.model]}, ${x.rule}: ${x.outcome}, ${x.tokens} tokens`}
                    >
                      <i style={{ height: `${Math.round((x.tokens / x.cap) * 100)}%` }} />
                    </button>
                  ))}
              </div>
              <b>{`${row.replies.filter(x => x.outcome === "right").length}/${row.replies.length}`}</b>
            </div>
          ))}
        </div>
        <div className={s.legend}>
          <span><i style={{ background: "var(--accent)" }} />right</span>
          <span><i style={{ background: "var(--ink-strong)" }} />wrong</span>
          <span><i style={{ background: "repeating-linear-gradient(135deg, var(--faint) 0 2px, transparent 2px 5px)" }} />out of tokens</span>
        </div>
      </Pane>
      <Pane label={`${NAME[r.model]} · ${NW[r.m].toLocaleString("en-US")} weights · ${r.rule}`}>
        <div className={s.stats} style={{ marginTop: 0 }}>
          <Readout label="answer" value={r.outcome === "timeout" ? "none" : r.said ?? (r.outcome === "right" ? r.rule : "wrong")} />
          <Readout label="tokens" value={`${r.tokens.toLocaleString("en-US")} / ${r.cap.toLocaleString("en-US")}`} />
          {r.cost !== undefined && <Readout label="cost" value={`$${r.cost.toFixed(2)}`} />}
        </div>
        <div className={l.excerpt}>
          {r.excerpt && r.excerpt.head ? (
            <>
              {r.excerpt.head}
              {r.excerpt.tail && (
                <>
                  <em>{"\n\n[ … ]\n\n"}</em>
                  {r.excerpt.tail}
                </>
              )}
            </>
          ) : (
            <em>
              {r.outcome === "timeout"
                ? "No answer text: the whole budget went on working through the network, and the cap arrived first."
                : "This answer is scored in the disguised round; its text isn't quoted here."}
            </em>
          )}
        </div>
        {r.model === "gpt-6.2-astra" && (
          <p className={s.note}>
            {"Astra's answer says it evaluated all 512 neighbourhoods in Python and prints the code. No tools were "}
            {"offered and the response holds only a final text answer, so the code is what it reported, not "}
            {"something anyone can see it run. The tables it gives are correct."}
          </p>
        )}
      </Pane>
    </Figure>
  );
}
