import type { CSSProperties } from "react";
import { ArrowLeft, ArrowRight } from "lucide-react";
import { renderArticle } from "./Article";
import { Tags } from "./Panels";
import { findPost, longDate, postHref, postsFor, SITE, type Lang, type Post } from "./blog";
import type { copy } from "./copy";

type C = (typeof copy)[number];

export function PostRows({ posts, lang, c }: { posts: Post[]; lang: Lang; c: C }) {
  return (
    <ol className="posts">
      {posts.map((p) => (
        <li key={p.slug}>
          <a href={postHref(p)} hrefLang={p.lang}>
            <span className="title" lang={p.lang}>
              {p.title}
            </span>
            <span className="sum" lang={p.lang}>
              {p.description}
            </span>
            <span className="meta">
              <time dateTime={p.date}>{longDate(p.date, lang)}</time>
              <span>
                {p.minutes} {c.minutes}
                {p.lang !== lang && ", " + c.otherOnly}
              </span>
              {p.draft && <strong>{c.draft}</strong>}
            </span>
            <ArrowRight aria-hidden />
          </a>
        </li>
      ))}
    </ol>
  );
}

export function BlogIndex({ lang, c, home }: { lang: Lang; c: C; home: string }) {
  const posts = postsFor(lang);
  return (
    <section className="stop" id="articles" data-chapter={c.blog} data-stop="blog" data-side="left" style={{ "--len": 150 } as CSSProperties}>
      <div className="panel">
        <div className="inner">
          <a className="crumb" href={home}>
            <ArrowLeft size={16} aria-hidden />
            {c.backHome}
          </a>
          <h1>{c.blog}</h1>
          <p className="sum">
            {c.blogIntro}{" "}
            <a className="inline" href={home + "feed.xml"} type="application/rss+xml" target="_blank">
              RSS
            </a>
          </p>
          {posts.length ? <PostRows posts={posts} lang={lang} c={c} /> : <p>{c.noPosts}</p>}
        </div>
      </div>
      <Tags count={2} />
    </section>
  );
}

export async function PostPage({ post, c, home }: { post: Post; c: C; home: string }) {
  const { content, headings } = await renderArticle(post.body);
  const other = findPost(post.slug, post.lang === "id" ? "en" : "id");
  const all = postsFor(post.lang);
  const at = all.findIndex((p) => p.slug === post.slug);
  const next = all.length > 1 ? all[(at + 1) % all.length] : undefined;
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "BlogPosting",
    headline: post.title,
    description: post.description,
    inLanguage: post.lang,
    datePublished: post.date,
    dateModified: post.updated ?? post.date,
    author: { "@type": "Person", name: "Adi Haditya Nursyam", url: SITE + "/about/" },
    mainEntityOfPage: SITE + postHref(post),
    image: SITE + (post.cover ?? "/og.jpg"),
  };
  return (
    <article className="post">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }}
      />
      <header className="stop post-head" id="article" data-chapter={post.title} data-stop={post.scene ?? "blog"} data-side="left" style={{ "--len": 125 } as CSSProperties}>
        <div className="panel">
          <div className="inner">
            <a className="crumb" href={home + "blog/"}>
              <ArrowLeft size={16} aria-hidden />
              {c.allPosts}
            </a>
            <h1>{post.title}</h1>
            <p className="sum">{post.description}</p>
            <div className="meta">
              <time dateTime={post.date}>{longDate(post.date, post.lang)}</time>
              <span>
                {post.minutes} {c.minutes}
              </span>
              {post.updated && (
                <span>
                  {c.updated} {longDate(post.updated, post.lang)}
                </span>
              )}
              {other && (
                <a href={postHref(other)} hrefLang={other.lang} lang={other.lang}>
                  {c.otherRead}
                </a>
              )}
              {post.draft && <strong>{c.draft}</strong>}
            </div>
          </div>
        </div>
      </header>
      <div className="sheet">
      {post.cover && (
        // eslint-disable-next-line @next/next/no-img-element -- size is unknown in Markdown
        <img className="cover" src={post.cover} alt="" />
      )}
      <div className="post-body">
        {headings.length > 1 && (
          <nav className="toc" aria-label={c.contents}>
            <h2>{c.contents}</h2>
            <ol>
              {headings.map((h) => (
                <li key={h.id}>
                  <a href={"#" + h.id}>{h.text}</a>
                </li>
              ))}
            </ol>
          </nav>
        )}
        <div className="prose">{content}</div>
      </div>
      {next && (
        <a className="next-project" href={postHref(next)} hrefLang={next.lang}>
          <div>
            {c.nextPost}
            <span lang={next.lang}>{next.title}</span>
          </div>
          <ArrowRight aria-hidden />
        </a>
      )}
      </div>
    </article>
  );
}
