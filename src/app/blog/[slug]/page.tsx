import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getWriting, getWritings } from "@/lib/writings";
import { Arrow } from "@/components/arrow";
import { ThemedImage } from "@/components/themed-image";
import { NotionBody } from "@/components/notion-body";
import { PostRail } from "@/components/post-rail";

// Posts written in Notion show up without a rebuild: pages are refreshed at most once a minute
// (keep in sync with NOTION_REVALIDATE), and new slugs are rendered on their first visit.
export const revalidate = 60;
export const dynamicParams = true;

export async function generateStaticParams() {
  return (await getWritings()).map(w => ({ slug: w.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const w = await getWriting(slug);
  return { title: w?.title, description: w?.summary };
}

const dateFormat = new Intl.DateTimeFormat("en-US", { month: "long", day: "numeric", year: "numeric", timeZone: "UTC" });

export default async function WritingPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const w = await getWriting(slug);
  if (!w) notFound();
  const { Body } = w;

  return (
    <article className="section scrim blog-post" data-content data-exclude>
      <header className="post-head">
        <Link href="/blog" className="back-link"><Arrow dir="left" /> Blog</Link>
        {w.kind && <p className="post-kicker">{w.kind}</p>}
        <h1 className="post-title">{w.title}</h1>
        {w.summary && <p className="post-deck">{w.summary}</p>}
        {w.note && <p className="post-deck post-note">{w.note}</p>}
        <dl className="post-meta">
          {w.date && (
            <div><dt>Published</dt><dd>{dateFormat.format(w.date)}</dd></div>
          )}
          <div><dt>Author</dt><dd>Nicole Lee</dd></div>
          <div><dt>Reading time</dt><dd>{w.minutes} min</dd></div>
          {w.source && (
            <div><dt>Source</dt><dd><a href={w.source} target="_blank" rel="noopener noreferrer">Full article</a></dd></div>
          )}
        </dl>
      </header>
      <div className="post-body">
        <aside className="post-rail"><PostRail title={w.title} /></aside>
        <div className="post-main">
          {w.image && w.caption && (
            <figure className="writing-art">
              <ThemedImage src={w.image} light={w.imageLight} alt={w.caption} loading="eager" />
              <figcaption>{w.caption}</figcaption>
            </figure>
          )}
          {w.question && (
            <p className="writing-question">
              <strong>Research question:</strong> {w.question}
            </p>
          )}
          {Body ? (
            <div className="prose"><Body /></div>
          ) : w.blocks ? (
            <div className="prose"><NotionBody blocks={w.blocks} /></div>
          ) : (
            // Converted from the Google Docs export; trusted, checked-in content.
            <div className="prose" dangerouslySetInnerHTML={{ __html: w.html ?? "" }} />
          )}
        </div>
      </div>
    </article>
  );
}
