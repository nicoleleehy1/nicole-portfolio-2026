"use client";

import { useEffect, useRef, useState } from "react";

// Motion helpers for the interactive figures.
//
// Two rules shape all of this.
//
// First, the settled value is what renders. Each hook returns its target
// unless an animation is actually in flight, so the server and the first
// client render agree and React has no hydration mismatch to report — the bug
// these figures hit before. An animation can only start after mount.
//
// Second, state is only ever set from inside a requestAnimationFrame callback,
// never synchronously in an effect body. The "nothing to animate" paths just
// return, because returning the target is already correct.

export const easeOutCubic = (t: number) => 1 - (1 - t) ** 3;
export const easeInOutCubic = (t: number) =>
  t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2;

/** True when the reader has asked for less motion. False during SSR. */
export function useReducedMotion() {
  const [quiet, setQuiet] = useState(false);
  useEffect(() => {
    const m = window.matchMedia("(prefers-reduced-motion: reduce)");
    const on = () => setQuiet(m.matches);
    on();
    m.addEventListener("change", on);
    return () => m.removeEventListener("change", on);
  }, []);
  return quiet;
}

/**
 * Follows `target`, easing towards it whenever it changes. Safe to put
 * straight into markup: it is the target until an animation is running.
 */
export function useTween(target: number, ms = 420, ease = easeOutCubic) {
  const quiet = useReducedMotion();
  const [anim, setAnim] = useState<number | null>(null);
  const from = useRef(target);
  const mounted = useRef(false);
  const raf = useRef(0);

  useEffect(() => {
    mounted.current = true;
    return () => cancelAnimationFrame(raf.current);
  }, []);

  useEffect(() => {
    if (!mounted.current || quiet || ms <= 0) {
      from.current = target;
      return;
    }
    const a = from.current;
    const b = target;
    if (a === b) return;
    const start = performance.now();
    const tick = (now: number) => {
      const t = Math.min(1, (now - start) / ms);
      const v = a + (b - a) * ease(t);
      from.current = t < 1 ? v : b;
      setAnim(t < 1 ? v : null);
      if (t < 1) raf.current = requestAnimationFrame(tick);
    };
    raf.current = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf.current);
  }, [target, ms, ease, quiet]);

  return quiet ? target : anim ?? target;
}

/**
 * The same, for a list of numbers — bar heights, dot positions. A change of
 * length settles immediately rather than interpolating between mismatched
 * lists, so adding a row never drags the existing ones around.
 */
export function useTweenAll(target: number[], ms = 420, ease = easeOutCubic) {
  const quiet = useReducedMotion();
  const [anim, setAnim] = useState<number[] | null>(null);
  const from = useRef(target);
  const mounted = useRef(false);
  const raf = useRef(0);

  useEffect(() => {
    mounted.current = true;
    return () => cancelAnimationFrame(raf.current);
  }, []);

  useEffect(() => {
    if (!mounted.current || quiet || ms <= 0 || from.current.length !== target.length) {
      from.current = target;
      return;
    }
    const a = from.current;
    if (a.every((v, i) => v === target[i])) return;
    const start = performance.now();
    const tick = (now: number) => {
      const t = Math.min(1, (now - start) / ms);
      const k = ease(t);
      const next = target.map((b, i) => a[i] + (b - a[i]) * k);
      from.current = t < 1 ? next : target;
      setAnim(t < 1 ? next : null);
      if (t < 1) raf.current = requestAnimationFrame(tick);
    };
    raf.current = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf.current);
  }, [target, ms, ease, quiet]);

  return quiet ? target : anim ?? target;
}

/**
 * A 1 -> 0 decay restarted whenever `key` changes, for a flash on something
 * that just happened. Settled at 0, so it never affects first paint.
 */
export function usePulse(key: unknown, ms = 520) {
  const quiet = useReducedMotion();
  const [v, setV] = useState(0);
  const first = useRef(true);
  const raf = useRef(0);

  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    if (quiet) return;
    const start = performance.now();
    const tick = (now: number) => {
      const t = Math.min(1, (now - start) / ms);
      setV(1 - t);
      if (t < 1) raf.current = requestAnimationFrame(tick);
    };
    raf.current = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf.current);
  }, [key, ms, quiet]);

  return quiet ? 0 : v;
}

/**
 * Calls `fn` once, the first time `ref`'s element is scrolled into view.
 *
 * The figures in the reference post start playing by themselves rather than
 * waiting to be clicked, which is most of why that post feels alive. Readers
 * who have asked for less motion are left alone.
 */
export function useFirstView(
  ref: { current: Element | null },
  fn: () => void,
  margin = "-15%",
) {
  const quiet = useReducedMotion();
  const done = useRef(false);
  const cb = useRef(fn);
  // kept in a ref so a new inline callback each render does not re-observe
  useEffect(() => {
    cb.current = fn;
  }, [fn]);

  useEffect(() => {
    const el = ref.current;
    if (!el || quiet || done.current) return;
    const io = new IntersectionObserver(
      entries => {
        for (const e of entries) {
          if (e.isIntersecting && !done.current) {
            done.current = true;
            cb.current();
            io.disconnect();
          }
        }
      },
      { rootMargin: `0px 0px ${margin} 0px`, threshold: 0.25 },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [ref, quiet, margin]);
}
