import fs from "node:fs";
import path from "node:path";
import matter from "gray-matter";

// Articles live in content/blog/<slug>/en.mdx and id.mdx. One language is enough;
// the other index then lists the article and links to the version that exists.

export const SITE = "https://adihnursyam.com";
export const LANGS = ["en", "id"] as const;
export type Lang = (typeof LANGS)[number];

export type Post = {
  slug: string;
  lang: Lang;
  title: string;
  description: string;
  date: string;
  updated?: string;
  tags: string[];
  cover?: string;
  /** The scene that stands next to the title, a name from app/world/places.ts */
  scene?: string;
  draft: boolean;
  minutes: number;
  body: string;
};

const ROOT = path.join(process.cwd(), "content", "blog");
const showDrafts = process.env.NODE_ENV === "development";

const day = (v: unknown, where: string) => {
  const s = v instanceof Date ? v.toISOString().slice(0, 10) : String(v ?? "");
  if (!/^\d{4}-\d{2}-\d{2}$/.test(s)) {
    throw new Error(`${where}: write the date as YYYY-MM-DD`);
  }
  return s;
};

function read(slug: string, lang: Lang): Post | null {
  const file = path.join(ROOT, slug, lang + ".mdx");
  if (!fs.existsSync(file)) return null;
  const where = `content/blog/${slug}/${lang}.mdx`;
  const { data, content } = matter(fs.readFileSync(file, "utf8"));
  for (const key of ["title", "description"]) {
    if (!data[key]) throw new Error(`${where}: "${key}" is missing`);
  }
  if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(slug)) {
    throw new Error(`${where}: use lowercase letters, numbers and hyphens in the folder name`);
  }
  const words = content.replace(/```[\s\S]*?```/g, "").split(/\s+/).length;
  return {
    slug,
    lang,
    title: String(data.title),
    description: String(data.description),
    date: day(data.date, where),
    updated: data.updated ? day(data.updated, where) : undefined,
    tags: (data.tags ?? []).map(String),
    cover: data.cover ? String(data.cover) : undefined,
    scene: data.scene ? String(data.scene) : undefined,
    draft: data.draft === true,
    minutes: Math.max(1, Math.round(words / 200)),
    body: content,
  };
}

let cache: Post[] | undefined;

export function allPosts(): Post[] {
  if (cache && !showDrafts) return cache;
  const slugs = fs.existsSync(ROOT)
    ? fs.readdirSync(ROOT, { withFileTypes: true }).filter((d) => d.isDirectory())
    : [];
  cache = slugs
    .flatMap((d) => LANGS.map((lang) => read(d.name, lang)))
    .filter((p): p is Post => p !== null && (showDrafts || !p.draft))
    .sort((a, b) => b.date.localeCompare(a.date) || a.slug.localeCompare(b.slug));
  return cache;
}

/** One entry per article, in this language when it exists. */
export function postsFor(lang: Lang): Post[] {
  const seen = new Map<string, Post>();
  for (const p of allPosts()) {
    if (!seen.has(p.slug) || p.lang === lang) seen.set(p.slug, p);
  }
  return [...seen.values()];
}

export const findPost = (slug: string, lang: Lang) =>
  allPosts().find((p) => p.slug === slug && p.lang === lang);

export const postHref = (p: Pick<Post, "slug" | "lang">) =>
  (p.lang === "id" ? "/id" : "") + "/blog/" + p.slug + "/";

export const longDate = (d: string, lang: Lang) =>
  new Date(d + "T00:00:00Z").toLocaleDateString(lang === "id" ? "id-ID" : "en-GB", {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  });

const xml = (s: string) =>
  s.replace(/[<>&"']/g, (c) => `&#${c.charCodeAt(0)};`);

export function feed(lang: Lang) {
  const base = SITE + (lang === "id" ? "/id" : "");
  const items = allPosts()
    .filter((p) => p.lang === lang)
    .map((p) => {
      const url = SITE + postHref(p);
      return `<item><title>${xml(p.title)}</title><link>${url}</link><guid>${url}</guid><description>${xml(p.description)}</description><pubDate>${new Date(p.date + "T00:00:00Z").toUTCString()}</pubDate></item>`;
    });
  return new Response(
    `<?xml version="1.0" encoding="UTF-8"?>\n<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom"><channel><title>Adi Haditya Nursyam</title><link>${base}/blog/</link><description>${lang === "id" ? "Catatan tentang robotika, software, dan mengajar." : "Notes on robotics, software, and teaching."}</description><language>${lang}</language><atom:link href="${base}/feed.xml" rel="self" type="application/rss+xml"/>${items.join("")}</channel></rss>\n`,
    { headers: { "Content-Type": "application/rss+xml; charset=utf-8" } },
  );
}
