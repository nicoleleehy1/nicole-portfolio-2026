"use client";

import { useEffect, useState } from "react";

type Heading = { id: string; text: string };

const slugify = (s: string) =>
  s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "") || "section";

// Sticky side rail for a blog post: the post title (once the header scrolls away), a table of contents
// built from the post's h2s, a reading progress bar, and share links. Works for mdx, Notion and html posts
// alike because it reads the rendered headings from the page.
export function PostRail({ title }: { title: string }) {
  const [headings, setHeadings] = useState<Heading[]>([]);
  const [active, setActive] = useState<string | null>(null);
  const [progress, setProgress] = useState(0);
  const [showTitle, setShowTitle] = useState(false);
  const [copied, setCopied] = useState(false);
  const [url, setUrl] = useState("");

  useEffect(() => {
    const prose = document.querySelector<HTMLElement>(".blog-post .prose");
    const head = document.querySelector<HTMLElement>(".post-head");
    if (!prose) return;

    const els = [...prose.querySelectorAll<HTMLElement>("h2")];
    const used = new Set<string>();
    const list = els.map(el => {
      let id = el.id || slugify(el.textContent ?? "");
      if (!el.id) {
        const base = id;
        for (let n = 2; used.has(id) || document.getElementById(id); n++) id = `${base}-${n}`;
        el.id = id;
      }
      used.add(id);
      return { id, text: (el.textContent ?? "").trim() };
    });

    const update = () => {
      const offset = window.innerHeight * 0.3;
      let current: string | null = null;
      for (const el of els) if (el.getBoundingClientRect().top - offset <= 0) current = el.id;
      setActive(current);
      const r = prose.getBoundingClientRect();
      const total = r.height - window.innerHeight * 0.6;
      setProgress(Math.max(0, Math.min(1, total > 0 ? -r.top / total : 1)));
      setShowTitle(head ? head.getBoundingClientRect().bottom < 0 : false);
    };

    const raf = requestAnimationFrame(() => {
      setHeadings(list);
      setUrl(window.location.href.split("#")[0]);
      update();
    });
    window.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("scroll", update);
      window.removeEventListener("resize", update);
    };
  }, []);

  const pct = Math.round(progress * 100);
  const ticks = 40;
  const lit = Math.round(progress * ticks);
  const share = encodeURIComponent(url);
  const text = encodeURIComponent(title);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {}
  };

  return (
    <div className="post-rail-inner">
      <p className={`post-rail-title${showTitle ? " is-shown" : ""}`} aria-hidden={!showTitle}>{title}</p>

      {headings.length > 0 && (
        <nav aria-label="Table of contents">
          <p className="post-rail-label">Contents</p>
          <ul className="post-tree">
            {headings.map(h => (
              <li key={h.id}>
                <a href={`#${h.id}`} className={active === h.id ? "is-active" : undefined}>{h.text}</a>
              </li>
            ))}
          </ul>
        </nav>
      )}

      <div className="post-progress" aria-label={`${pct}% read`}>
        <span className="post-progress-ticks" aria-hidden>
          {Array.from({ length: ticks }, (_, i) => (
            <i key={i} className={i < lit ? "on" : undefined} />
          ))}
        </span>
        <span className="post-progress-pct">{String(pct).padStart(2, "0")}%</span>
      </div>

      <div className="post-share">
        <p className="post-rail-label">Share</p>
        <ul className="post-tree">
          <li><a href={`https://x.com/intent/post?url=${share}&text=${text}`} target="_blank" rel="noopener noreferrer">X</a></li>
          <li><a href={`https://www.linkedin.com/sharing/share-offsite/?url=${share}`} target="_blank" rel="noopener noreferrer">LinkedIn</a></li>
          <li><a href={`mailto:?subject=${text}&body=${share}`}>Email</a></li>
          <li><button type="button" onClick={copy}>{copied ? "Copied" : "Copy URL"}</button></li>
        </ul>
      </div>
    </div>
  );
}
