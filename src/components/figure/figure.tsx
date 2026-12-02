"use client";

import { useId, useRef, useState, type ReactNode } from "react";
import { useFirstView } from "./motion";
import s from "./figure.module.css";

// Shared frame for the interactive figures in my posts: a bordered panel with a title and its controls
// on top, the live thing in the middle, and a numbered caption underneath.

export function Figure({
  n,
  title,
  controls,
  setup,
  caption,
  children,
  wideLeft,
  stack,
  onFirstView,
}: {
  n: number;
  title: string;
  controls?: ReactNode;
  setup?: ReactNode;
  caption: ReactNode;
  children: ReactNode;
  // gives the first pane more room than the second, for a figure whose left side is a list
  wideLeft?: boolean;
  // puts the panes one above the other instead of side by side
  stack?: boolean;
  // runs once when the figure is first scrolled into view, so a figure that
  // has something to play can start on its own
  onFirstView?: () => void;
}) {
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLElement | null>(null);
  useFirstView(box, () => onFirstView?.());
  return (
    <figure className={s.fig} ref={box}>
      <div className={s.panel}>
        <div className={s.head}>
          <h4 className={s.title}>{title}</h4>
          <div className={s.ctrls}>
            {controls}
            {setup && (
              <button
                type="button"
                className={`${s.setupBtn}${open ? ` ${s.on}` : ""}`}
                onClick={() => setOpen(o => !o)}
                aria-expanded={open}
              >
                <span aria-hidden>ⓘ</span> Setup
              </button>
            )}
          </div>
        </div>
        {setup && open && <div className={s.setup}>{setup}</div>}
        <div className={`${s.body}${wideLeft ? ` ${s.bodyWide}` : ""}${stack ? ` ${s.bodyStack}` : ""}`}>{children}</div>
      </div>
      <figcaption className={s.cap}>
        <span className={s.capNum}>Figure {n}</span>
        <span className={s.capText}>{caption}</span>
      </figcaption>
    </figure>
  );
}

// A row of mutually exclusive buttons, like the Game / Layout switches in the reference figures.
export function Seg<T extends string | number>({
  label,
  value,
  options,
  onChange,
}: {
  label?: string;
  value: T;
  options: { value: T; label: string }[];
  onChange: (v: T) => void;
}) {
  const id = useId();
  return (
    <div className={s.group}>
      {label && <span className={s.groupLabel} id={id}>{label}</span>}
      <div className={s.seg} role="group" aria-labelledby={label ? id : undefined}>
        {options.map(o => (
          <button
            key={String(o.value)}
            type="button"
            className={`${s.segBtn}${o.value === value ? ` ${s.on}` : ""}`}
            aria-pressed={o.value === value}
            onClick={() => onChange(o.value)}
          >
            {o.label}
          </button>
        ))}
      </div>
    </div>
  );
}

export function Btn({ children, onClick, disabled }: { children: ReactNode; onClick: () => void; disabled?: boolean }) {
  return (
    <button type="button" className={s.btn} onClick={onClick} disabled={disabled}>
      {children}
    </button>
  );
}

export function Readout({ label, value }: { label: string; value: ReactNode }) {
  return (
    <span className={s.readout}>
      {label} <b>{value}</b>
    </span>
  );
}

export function Pane({ label, children, wide }: { label: string; children: ReactNode; wide?: boolean }) {
  return (
    <div className={wide ? `${s.pane} ${s.wide}` : s.pane}>
      <p className={s.paneLabel}>{label}</p>
      {children}
    </div>
  );
}

export { s as figStyles };
