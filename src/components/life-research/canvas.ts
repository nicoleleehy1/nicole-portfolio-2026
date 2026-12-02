"use client";

import { useEffect, useRef } from "react";

// A canvas that keeps itself sized to its box at the screen's pixel density, and redraws when the
// box changes size or the site's theme flips (the colours come from CSS variables).

export function useCanvas(draw: (ctx: CanvasRenderingContext2D, w: number, h: number) => void) {
  const ref = useRef<HTMLCanvasElement>(null);
  const fn = useRef(draw);
  useEffect(() => {
    fn.current = draw;
    const c = ref.current;
    const ctx = c?.getContext("2d");
    if (c && ctx && c.width) fn.current(ctx, c.width, c.height);
  });
  useEffect(() => {
    const c = ref.current;
    if (!c) return;
    const paint = () => {
      const ctx = c.getContext("2d");
      if (ctx && c.width) fn.current(ctx, c.width, c.height);
    };
    const ro = new ResizeObserver(() => {
      const dpr = window.devicePixelRatio || 1;
      const w = Math.max(1, Math.round(c.clientWidth * dpr));
      c.width = w;
      c.height = Math.round((w * (Number(c.dataset.ratio) || 1)));
      paint();
    });
    ro.observe(c);
    const mo = new MutationObserver(paint);
    mo.observe(document.documentElement, { attributes: true, attributeFilter: ["class", "data-theme", "style"] });
    return () => { ro.disconnect(); mo.disconnect(); };
  }, []);
  return ref;
}

/** "r, g, b" for a site colour variable such as --glow, or a hex one such as --warm. */
export function rgbOf(el: Element, name: string) {
  const v = getComputedStyle(el).getPropertyValue(name).trim();
  if (v.startsWith("#")) {
    const h = v.length === 4 ? [...v.slice(1)].map(x => x + x).join("") : v.slice(1, 7);
    return [0, 2, 4].map(i => parseInt(h.slice(i, i + 2), 16)).join(", ");
  }
  const m = /rgba?\(([^)]+)\)/.exec(v);
  if (m) return m[1].split(",").slice(0, 3).join(",");
  return v;
}
