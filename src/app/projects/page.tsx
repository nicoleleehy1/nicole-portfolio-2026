import type { Metadata } from "next";
import { projects } from "../metadata";
import { Gallery, type GalleryItem } from "../../components/gallery";
import { AsterCaseStudy } from "../../components/case-studies/aster";
import { CodeMRICaseStudy } from "../../components/case-studies/codemri";
import { PokerLabCaseStudy } from "../../components/case-studies/pokerlab";
import { ProjectShowcase, type ShowcaseItem } from "../../components/project-showcase";
import { NotionBody } from "../../components/notion-body";
import { getBlocks, getNotionProjects, type NotionBlock } from "../../lib/notion";
import "./showcase.css";
import "./project-page.css";

// Case studies shown in the popup in place of "What I did", keyed by Project.caseStudy.
const caseStudies = {
  aster: <AsterCaseStudy />,
  codemri: <CodeMRICaseStudy />,
  pokerlab: <PokerLabCaseStudy />,
};

export const metadata: Metadata = { title: "Projects" };

// Write-ups can be edited in the Notion "Projects" database (see getNotionProjects); the page
// checks for edits at most once a minute, like the blog.
export const revalidate = 60;
const showDrafts = process.env.NODE_ENV !== "production";

type Project = (typeof projects)[number];

// The project with its Notion row laid over it, plus the Notion page body when it replaces the write-up.
async function withNotion(): Promise<{ p: Project; blocks?: NotionBlock[] }[]> {
  const rows = await getNotionProjects().catch(err => {
    console.error("Could not load Notion projects:", err);
    return [];
  });
  return Promise.all(
    projects.map(async p => {
      const n = rows.find(r => r.name.toLowerCase() === p.name.toLowerCase() && (!r.draft || showDrafts));
      if (!n) return { p };
      const merged: Project = {
        ...p,
        event: n.event ?? p.event,
        stack: n.stack ?? p.stack,
        link: n.link ?? p.link,
        award: n.award ?? p.award,
        summary: n.tagline ? [n.tagline, ...(p.summary ?? []).slice(1)] : p.summary,
      };
      if (n.useSite) return { p: merged };
      const blocks = await getBlocks(n.id).catch(() => [] as NotionBlock[]);
      return blocks.length > 0 ? { p: { ...merged, summary: [n.tagline ?? p.summary?.[0] ?? ""] }, blocks } : { p: merged };
    }),
  );
}

const toItem = ({ p, blocks }: { p: Project; blocks?: NotionBlock[] }): GalleryItem => ({
  title: p.name,
  subtitle: p.event,
  category: p.event === "Personal Project" ? "Personal" : "Hackathons & Competitions",
  image: p.image,
  ascii: p.ascii,
  award: p.award,
  props: [
    { label: "Event", value: p.event },
    ...(p.award ? [{ label: "Award", value: p.award }] : []),
    { label: "Stack", value: p.stack },
    p.link
      ? { label: "Link", value: p.link.includes("github.com") ? "Code" : "Live", href: p.link }
      : { label: "Link", value: "Private" },
  ],
  summary: p.summary,
  bulletsLabel: "What I did",
  bullets: blocks ? [] : p.desc,
  body: blocks ? (
    <div className="proj-notion">
      <NotionBody blocks={blocks} />
    </div>
  ) : (
    p.caseStudy && caseStudies[p.caseStudy]
  ),
  images: p.images,
});

// Dithered illustration for each project in the showcase: mask file prefix and width / height.
const art: Record<string, [string, number]> = {
  "Hackathons @ Berkeley": ["teddy2", 900 / 1365],
  PokerLab: ["pokerlab", 900 / 693],
  Aster: ["aster2", 900 / 870],
  CodeMRI: ["codemri", 900 / 681],
  "After You": ["after-you", 900 / 597],
  Flusk: ["flusk", 900 / 648],
  Stoich: ["stoich", 900 / 759],
  "Synapse AI": ["synapse", 824 / 647],
  "Mechanistic Interpretability": ["peonyB", 900 / 1344],
};

// Same rule as gallerySlug in gallery.tsx (a client module, so it can't be called here).
const slug = (title: string) => title.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

const toShowcase = (list: Project[]): ShowcaseItem[] => list
  .filter(p => art[p.name])
  .map(p => ({
    slug: slug(p.name),
    title: p.name,
    event: p.event,
    line: p.summary?.[0] ?? "",
    art: art[p.name][0],
    ratio: art[p.name][1],
  }));

export default async function ProjectsPage() {
  const merged = await withNotion();
  const items = merged.map(toItem);
  const showcase = toShowcase(merged.map(m => m.p));
  return (
    <section className="section scrim" data-content data-exclude>
      <Gallery title="selected projects" items={items} filterLabel="Type" wide hideGrid intro={<ProjectShowcase items={showcase} />} />
    </section>
  );
}
