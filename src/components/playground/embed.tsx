"use client";
import type { ComponentType } from "react";
import type { LabProps } from "./controls";
import { GameOfLife } from "./game-of-life";
import { LABS } from "./lab-stages";

// A playground experiment dropped into a blog post, live and interactive, optionally starting from a preset scene.
// Usage in MDX: <Experiment slug="boids" preset="no-alignment" />
export function Experiment({ slug, preset }: { slug: string; preset?: string }) {
  const Stage: ComponentType<LabProps> | undefined = slug === "game-of-life" ? GameOfLife : LABS[slug];
  if (!Stage) return null;
  return (
    <div className="pg-embed">
      <Stage preset={preset} />
    </div>
  );
}
