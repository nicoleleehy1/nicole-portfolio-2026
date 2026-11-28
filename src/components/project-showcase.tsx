import type { CSSProperties } from "react";

// A project as the collage needs it. Each one has a 1-bit dithered illustration in /public/projects/showcase:
// <art>-lightp.png (lit dots, used on the dark theme), <art>-darkp.png (shadow dots, used on the light theme)
// and <art>-cut.png (the outline of the backing).
export type ShowcaseItem = {
  slug: string;
  title: string;
  event: string;
  line: string;
  art: string;
  // width / height of the illustration
  ratio: number;
};

// width / height of the padded masks used for the collage cut-outs
const CUT_RATIO: Record<string, number> = {
  aster2: 928 / 898,
  synapse: 852 / 675,
  codemri: 928 / 709,
  teddy2: 928 / 1393,
  "after-you": 928 / 625,
  pokerlab: 928 / 721,
  flusk: 928 / 676,
  stoich: 928 / 787,
  peonyB: 928 / 1372,
};

// The illustration on a backing in the page colour that is a little bigger than the object,
// so each piece gets a thin cut-out edge and stands apart from whatever is behind it.
function Art({ item }: { item: ShowcaseItem }) {
  return (
    <span
      className="dith-wrap"
      style={
        {
          "--light": `url(/projects/showcase/${item.art}-lightp.png)`,
          "--dark": `url(/projects/showcase/${item.art}-darkp.png)`,
          "--shape": `url(/projects/showcase/${item.art}-cut.png)`,
          aspectRatio: CUT_RATIO[item.art] ?? item.ratio,
        } as CSSProperties
      }
    >
      <span className="dith" role="img" aria-label={item.title} />
    </span>
  );
}

// Projects as a collage of overlapping 1-bit illustrations (Nicole's own arrangement on a 1080 x 652 stage).
// Hovering a piece lifts it; clicking opens that project's full-screen page via #slug.
const COLLAGE: Record<string, { x: number; y: number; w: number; r: number; z: number }> = {
  "synapse-ai": { x: 85, y: 120, w: 381, r: 0, z: 1 },
  "hackathons-berkeley": { x: 333, y: 33, w: 268, r: 0, z: 2 },
  "after-you": { x: 292, y: 302, w: 178, r: 0, z: 3 },
  flusk: { x: 639, y: 187, w: 268, r: 0, z: 4 },
  "mechanistic-interpretability": { x: 523, y: 32, w: 287, r: 0, z: 5 },
  aster: { x: 581, y: 258, w: 376, r: 0, z: 6 },
  codemri: { x: 108, y: 363, w: 351, r: 0, z: 7 },
  pokerlab: { x: 412, y: 336, w: 300, r: 0, z: 8 },
  stoich: { x: 354, y: 424, w: 188, r: 0, z: 9 },
};
export function ProjectShowcase({ items }: { items: ShowcaseItem[] }) {
  return (
    <div className="sc-collage" aria-label="Projects">
      {items.map(item => {
        const c = COLLAGE[item.slug];
        if (!c) return null;
        return (
          <a
            key={item.slug}
            href={`#${item.slug}`}
            className="sc-collage-piece"
            style={
              {
                left: `${(c.x / 1080) * 100}%`,
                top: `${(c.y / 652) * 100}%`,
                width: `${(c.w / 1080) * 100}%`,
                zIndex: c.z,
                "--r": `${c.r}deg`,
              } as CSSProperties
            }
          >
            <Art item={item} />
            <span className="sc-collage-tag">
              {item.title.toLowerCase()} · {item.event.toLowerCase()}
            </span>
          </a>
        );
      })}
    </div>
  );
}
