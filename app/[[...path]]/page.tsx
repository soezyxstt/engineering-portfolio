import type { CSSProperties } from "react";
import type { Metadata } from "next";
import Image from "next/image";
import {
  ArrowUpRight,
  ArrowUp,
  ArrowLeft,
  ArrowRight,
  Download,
  MapPin,
  Menu,
} from "lucide-react";
import { projects, type Project } from "../projects";
import { copy } from "../copy";
import { about, teaching, ui } from "../about";
import Model from "../Model";
import ExperienceList from "../ExperienceList";
import { BlogIndex, PostPage, PostRows } from "../BlogViews";
import { allPosts, findPost, LANGS, postsFor, SITE } from "../blog";
import logo from "../icon.svg";

const resumes = (["EN", "ID"] as const).map((language) => ({
  language,
  href: "/resume/Adi-Haditya-Nursyam-General-Resume-" + language + ".pdf",
}));

const featured = projects.filter((p) => p.tier === "featured");
const cases = projects.filter((p) => p.tier === "case");
const builds = projects.filter((p) => p.tier === "build");
const documented = projects.filter((p) => p.tier !== "build");

type Props = { params: Promise<{ path?: string[] }> };
type C = (typeof copy)[number];
type Section = "home" | "work" | "detail" | "about" | "teaching" | "blog" | "post";

export const dynamicParams = false;

export function generateStaticParams() {
  return [[], ["id"]].flatMap((prefix) => [
    { path: prefix },
    { path: [...prefix, "work"] },
    { path: [...prefix, "about"] },
    { path: [...prefix, "teaching"] },
    { path: [...prefix, "blog"] },
    ...documented.map((p) => ({ path: [...prefix, "work", p.slug] })),
    ...allPosts()
      .filter((p) => (p.lang === "id") === (prefix[0] === "id"))
      .map((p) => ({ path: [...prefix, "blog", p.slug] })),
  ]);
}

async function route({ params }: Props) {
  const path = (await params).path ?? [];
  const i = path[0] === "id" ? 1 : 0;
  const rest = path.slice(i);

  let section: Section = "home";
  let index = -1;

  if (rest.length === 1 && rest[0] === "work") {
    section = "work";
  } else if (rest.length === 1 && rest[0] === "about") {
    section = "about";
  } else if (rest.length === 1 && rest[0] === "teaching") {
    section = "teaching";
  } else if (rest.length === 2 && rest[0] === "work") {
    index = documented.findIndex((p) => p.slug === rest[1]);
    section = index >= 0 ? "detail" : "work";
  } else if (rest[0] === "blog") {
    section = rest.length === 2 ? "post" : "blog";
  }

  // An article may exist in one language only; the switch then opens the other index
  const tail = rest.join("/") + (rest.length ? "/" : "");
  const slug = section === "post" ? rest[1] : "";
  const tails = LANGS.map((l) => (slug && !findPost(slug, l) ? "blog/" : tail));

  return {
    i,
    section,
    index,
    c: copy[i],
    home: i ? "/id/" : "/",
    tail,
    tails,
    post: slug ? findPost(slug, LANGS[i]) : undefined,
  };
}

export async function generateMetadata(props: Props): Promise<Metadata> {
  const { i, section, index, c, home, tail, tails, post } = await route(props);
  const p = documented[index];
  const [title, description] = post
    ? [post.title, post.description]
    : section === "detail" && p
      ? [p.name, p.summary[i]]
      : section === "work"
        ? [c.all, c.allIntro]
        : section === "about"
          ? [ui.about[i], c.aboutIntro]
          : section === "teaching"
            ? [c.teaching, c.teachingIntro]
            : section === "blog"
              ? [c.blog, c.blogIntro]
              : [c.role, c.intro];
  const languages = Object.fromEntries(
    LANGS.filter((_, k) => tails[k] === tail).map((l, k, all) => [
      l,
      (all[k] === "id" ? "/id/" : "/") + tail,
    ]),
  );
  return {
    title: title + " · Adi Haditya Nursyam",
    description,
    alternates: {
      canonical: home + tail,
      languages,
      types: {
        "application/rss+xml": [{ url: home + "feed.xml", title: "Adi Haditya Nursyam" }],
      },
    },
    openGraph: {
      title,
      description,
      url: home + tail,
      siteName: "Adi Haditya Nursyam",
      locale: i ? "id_ID" : "en_US",
      images: post?.cover ?? "/og.jpg",
      ...(post
        ? {
            type: "article" as const,
            publishedTime: post.date,
            modifiedTime: post.updated,
            authors: [SITE + "/about/"],
          }
        : { type: "website" as const }),
    },
    twitter: { card: "summary_large_image" },
  };
}

const year = (p: Project, c: C) => p.year.replace("now", c.now);
const href = (home: string, p: Project) =>
  p.tier === "build" ? (p.url ?? p.repo ?? "#") : home + "work/" + p.slug + "/";

export default async function Page(props: Props) {
  const { i, section, index, c, home, tails, post } = await route(props);
  const p = documented[index];

  const links = (
    <>
      <a
        href={home + "work/"}
        aria-current={
          section === "work" || section === "detail" ? "page" : undefined
        }
      >
        {c.work}
      </a>
      <a
        href={home + "about/"}
        aria-current={section === "about" ? "page" : undefined}
      >
        {ui.about[i]}
      </a>
      <a
        href={home + "teaching/"}
        aria-current={section === "teaching" ? "page" : undefined}
      >
        {c.teaching}
      </a>
      <a
        href={home + "blog/"}
        aria-current={section === "blog" || section === "post" ? "page" : undefined}
      >
        {c.blog}
      </a>
      <a
        href={resumes[i].href}
        hrefLang={resumes[i].language.toLowerCase()}
        target="_blank"
        rel="noopener"
        type="application/pdf"
      >
        Resume <ArrowUpRight size={15} aria-hidden />
      </a>
    </>
  );

  return (
    <>
      <header id="top" className="masthead">
        <a aria-label="Adi Haditya Nursyam" className="brand" href={home}>
          <Image src={logo} alt="" width={39} height={35} />
        </a>
        <nav>{links}</nav>
        <div className="lang">
          <a href={"/" + tails[0]} aria-current={!i}>
            EN
          </a>
          <span>/</span>
          <a href={"/id/" + tails[1]} aria-current={!!i}>
            ID
          </a>
        </div>
        <a className="contact" href="#contact">
          {c.contact}
          <ArrowUpRight size={17} />
        </a>
        <details>
          <summary aria-label={c.menu}>
            <Menu />
          </summary>
          <div>{links}</div>
        </details>
      </header>
      <main>
        {section === "detail" && p ? (
          <Detail p={p} i={i} c={c} home={home} />
        ) : section === "work" ? (
          <Index i={i} c={c} home={home} />
        ) : section === "about" ? (
          <AboutPage i={i} c={c} home={home} />
        ) : section === "teaching" ? (
          <TeachingPage i={i} c={c} home={home} />
        ) : post ? (
          <PostPage post={post} c={c} home={home} />
        ) : section === "blog" ? (
          <BlogIndex lang={LANGS[i]} c={c} home={home} />
        ) : (
          <Home i={i} c={c} home={home} />
        )}
      </main>
      <footer id="contact" data-chapter={c.contact}>
        <div className="world-slot" data-world="orbit" />
        <h2 data-reveal="up">{c.talk}</h2>
        <p data-reveal="up" style={{ "--d": "70ms" } as CSSProperties}>
          {c.invite}
        </p>
        <a
          className="mail"
          href="mailto:soezyxst@gmail.com"
          data-reveal="up"
          style={{ "--d": "130ms" } as CSSProperties}
        >
          soezyxst@gmail.com <ArrowUpRight />
        </a>
        <div
          className="resumes"
          data-reveal="up"
          style={{ "--d": "190ms" } as CSSProperties}
        >
          Resume (PDF)
          {resumes.map(({ language, href }) => (
            <a
              key={language}
              download
              href={href}
              hrefLang={language.toLowerCase()}
              aria-label={"Resume " + language + " (PDF)"}
            >
              {language}
              <Download size={15} aria-hidden />
            </a>
          ))}
        </div>
        <div className="strip">
          © Adi Haditya Nursyam
          <div />
          <a href="#top">
            {c.top}
            <ArrowUp />
          </a>
        </div>
      </footer>
    </>
  );
}

type View = { i: number; c: C; home: string };

function Shot({
  p,
  eager,
  world,
}: {
  p: Project;
  eager?: boolean;
  world?: string;
}) {
  return (
    <div className={"shot " + p.slug} data-world={world}>
      {p.image && (
        <Image
          src={p.image}
          alt=""
          width={1440}
          height={900}
          loading={eager ? "eager" : undefined}
        />
      )}
    </div>
  );
}

const Arm = ({ c }: { c: C }) => (
  <Model
    label={c.model}
    guide={c.draw}
    erase={c.erase}
    collapse={c.collapse}
    expand={c.expand}
  />
);

function Back({ href, label }: { href: string; label: string }) {
  return (
    <a className="crumb" href={href}>
      <ArrowLeft size={16} aria-hidden />
      {label}
    </a>
  );
}

function Testimonials() {
  return (
    <div className="cards" lang="id">
      <blockquote data-reveal="up" style={{ "--d": "60ms" } as CSSProperties}>
        “Materi yang diajarin nya juga mudah buat dipahami :D. Di tambah kak Adi
        yang super sabar dan super baik buat ngajarin suatu hal pelan-pelan.”
        <cite>
          Yomi Gita <span>MS’24 / Bandung</span>
        </cite>
      </blockquote>
      <blockquote data-reveal="up" style={{ "--d": "160ms" } as CSSProperties}>
        “malah bikin aku lebih berani nanya belajar dan akhirnya paham... he
        really makes sure you actually learn, bukan cuma ngapalin soal dan
        catatan :D”
        <cite>
          Agatha <span>GD’25 / Bandung</span>
        </cite>
      </blockquote>
    </div>
  );
}

function Home({ i, c, home }: View) {
  const posts = postsFor(LANGS[i]).slice(0, 3);
  return (
    <>
      <section className="showcase" id="hero" data-chapter={c.selected}>
        <h1 aria-label="Adi Haditya Nursyam">
          {["Adi", "Haditya", "Nursyam"].map((word, n) => (
            <span key={word} aria-hidden="true">
              <span style={{ "--d": `${n * 90}ms` } as CSSProperties}>{word}</span>
            </span>
          ))}
        </h1>
        <p className="intro">{c.intro}</p>
        <section id="work" aria-label={c.selected}>
          {featured.map((item) => (
            <a className="project" key={item.slug} href={href(home, item)}>
              <span>{item.name}</span>
              <Shot p={item} />
            </a>
          ))}
        </section>
        <Arm c={c} />
      </section>
      <div className="strip">
        <span>
          <MapPin size={16} aria-hidden /> Bandung, Indonesia
        </span>
        <div />
        <a href="https://github.com/soezyxstt">
          GitHub <ArrowUpRight aria-hidden />
        </a>
        <a href="https://www.linkedin.com/in/adihnursyam/">
          LinkedIn <ArrowUpRight aria-hidden />
        </a>
      </div>

      <section
        className="features"
        id="projects"
        aria-label={c.selected}
        data-chapter={c.work}
      >
        {featured.map((item) => (
          <div className={"feature tint-" + item.slug} key={item.slug}>
            <div className="feature-text">
              <h2>
                <a href={href(home, item)}>{item.name}</a>
              </h2>
              <div>
                <p>{item.summary[i]}</p>
                <small>
                  {item.category[i]}, {year(item, c)}
                </small>
                <a
                  className="primary"
                  href={href(home, item)}
                  aria-label={c.view + ": " + item.name}
                >
                  {c.view}
                  <ArrowRight size={17} aria-hidden />
                </a>
              </div>
            </div>
            <a
              className="feature-shot"
              href={href(home, item)}
              tabIndex={-1}
              aria-hidden="true"
            >
              <Shot p={item} world="ring" />
            </a>
          </div>
        ))}
      </section>

      <section className="block" id="more-work" data-chapter={c.more}>
        <div className="heading">
          <h2 data-reveal="up">{c.more}</h2>
          <div className="world-slot" data-world="grid" />
          <a className="primary" href={home + "work/"}>
            {c.seeAll} ({projects.length})
            <ArrowRight size={17} aria-hidden />
          </a>
        </div>
        <div className="grid">
          {cases.map((item, idx) => (
            <a
              className="tile"
              key={item.slug}
              href={href(home, item)}
              data-reveal="curtain"
              style={{ "--d": `${(idx % 3) * 75}ms` } as CSSProperties}
            >
              <Shot p={item} />
              <span>{item.name}</span>
              <small>
                {item.category[i]}, {year(item, c)}
              </small>
            </a>
          ))}
        </div>
      </section>

      <section className="block band about" id="about" data-chapter={ui.about[i]}>
        <figure className="portrait" data-reveal="curtain" data-parallax="" data-world="ring">
          <Image
            src="/me_photo.jpeg"
            alt="Adi Haditya Nursyam"
            width={852}
            height={1516}
          />
        </figure>
        <div className="about-text">
          <h2 data-reveal="up">{ui.about[i]}</h2>
          <div className="bio" data-reveal="up">
            {about.bio.map((b) => (
              <p key={b[0]}>{b[i]}</p>
            ))}
          </div>
          <dl className="facts two" data-reveal="up">
            {about.facts.map((f) => (
              <div key={f.label[0]}>
                <dt>{f.label[i]}</dt>
                <dd>{f.value[i]}</dd>
              </div>
            ))}
          </dl>
          <a className="primary" href={home + "about/"}>
            {c.moreAbout}
            <ArrowRight size={17} aria-hidden />
          </a>
        </div>
      </section>

      <section className="block" id="teaching" data-chapter={c.teaching}>
        <div className="heading">
          <h2 data-reveal="up">{c.teaching}</h2>
          <a className="primary" href={home + "teaching/"}>
            {c.moreTeaching}
            <ArrowRight size={17} aria-hidden />
          </a>
        </div>
        <Taught c={c} world="wave" />
        <Testimonials />
      </section>

      {posts.length > 0 && (
        <section className="block ruled" id="blog" data-chapter={c.blog}>
          <div className="heading">
            <h2 data-reveal="up">{c.blog}</h2>
            <div className="world-slot" data-world="helix" />
            <a className="primary" href={home + "blog/"}>
              {c.allPosts}
              <ArrowRight size={17} aria-hidden />
            </a>
          </div>
          <PostRows posts={posts} lang={LANGS[i]} c={c} />
        </section>
      )}
    </>
  );
}

function Taught({ c, world }: { c: C; world?: string }) {
  return (
    <div className="stats">
      <div>
        <strong role="img" aria-label="100+">
          <span aria-hidden="true" data-count="100">
            100
          </span>
          <span aria-hidden="true">+</span>
        </strong>
        {c.students}
      </div>
      <div className="lesson">
        {world && <div className="world-slot" data-world={world} />}
        <p data-reveal="up">{c.lesson}</p>
      </div>
    </div>
  );
}

function AboutPage({ i, c, home }: View) {
  return (
    <>
      <section className="page-head" id="profile" data-chapter={ui.about[i]}>
        <Back href={home} label={c.backHome} />
        <div className="about">
          <figure className="portrait" data-parallax="" data-world="ring">
            <Image
              src="/me_photo.jpeg"
              alt="Adi Haditya Nursyam"
              width={852}
              height={1516}
              priority
            />
          </figure>
          <div className="about-text">
            <h1 className="page-title">{ui.about[i]}</h1>
            <div className="bio">
              {about.bio.map((b) => (
                <p key={b[0]}>{b[i]}</p>
              ))}
            </div>
            <dl className="facts two">
              {about.facts.map((f) => (
                <div key={f.label[0]}>
                  <dt>{f.label[i]}</dt>
                  <dd>{f.value[i]}</dd>
                </div>
              ))}
            </dl>
          </div>
          <div className="skills" data-reveal="up">
            {about.skills.map((k) => (
              <div key={k.label[0]}>
                <h3>{k.label[i]}</h3>
                <p>{k.items.join(", ")}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section
        className="block band"
        id="experience"
        data-chapter={ui.experience[i]}
      >
        <h2 data-reveal="up">{ui.experience[i]}</h2>
        <ExperienceList
          entries={about.experience}
          i={i}
          labels={{
            all: c.filterAll,
            software: c.filterSoftware,
            engineering: c.filterEngineering,
            teaching: c.filterTeaching,
            leadership: c.filterLeadership,
            now: c.now,
          }}
        />
      </section>
    </>
  );
}

function TeachingPage({ i, c, home }: View) {
  return (
    <>
      <section className="page-head" id="overview" data-chapter={c.teaching}>
        <Back href={home} label={c.backHome} />
        <div className="lead">
          <h1 className="page-title">{c.teaching}</h1>
          <p>{c.teachingIntro}</p>
          <div className="world-slot" data-world="wave" />
        </div>
        <Taught c={c} />
        <dl className="facts" data-reveal="up" style={{ "--d": "140ms" } as CSSProperties}>
          {teaching.facts.map((f) => (
            <div key={f.label[0]}>
              <dt>{f.label[i]}</dt>
              <dd>{f.value[i]}</dd>
            </div>
          ))}
        </dl>
      </section>

      <section
        className="block band"
        id="courses"
        data-chapter={c.coursesTitle}
      >
        <div className="heading">
          <div>
            <h2 data-reveal="up">{c.coursesTitle}</h2>
            <p className="subnote" data-reveal="up" style={{ "--d": "70ms" } as CSSProperties}>
              {c.coursesNote}
            </p>
          </div>
          <a
            className="primary"
            href="https://tutor.adihnursyam.com"
            target="_blank"
            rel="noopener"
            data-reveal="up"
            style={{ "--d": "110ms" } as CSSProperties}
          >
            {c.openCatalog}
            <ArrowUpRight size={17} />
          </a>
        </div>
        <ol className="courses">
          {teaching.courses.map((course, idx) => (
            <li
              key={course.code}
              data-reveal="up"
              style={{ "--d": `${idx * 55}ms` } as CSSProperties}
            >
              <a href={course.url} target="_blank" rel="noopener">
                <span className="code">{course.code}</span>
                <span className="name">{course.name[i]}</span>
                <span className="detail">{course.detail[i]}</span>
                <ArrowUpRight size={17} />
              </a>
            </li>
          ))}
        </ol>
      </section>

      <section
        className="block"
        id="testimonials"
        data-chapter={c.testimonialsTitle}
      >
        <h2 data-reveal="up">{c.testimonialsTitle}</h2>
        <Testimonials />
      </section>
    </>
  );
}

function Index({ i, c, home }: View) {
  return (
    <section className="index">
      <Back href={home} label={c.backHome} />
      <div className="lead">
        <h1 className="page-title">{c.all}</h1>
        <p>{c.allIntro}</p>
        <div className="world-slot" data-world="grid" />
      </div>
      <ol className="rows">
        {documented.map((item, n) => (
          <li
            key={item.slug}
            data-reveal="up"
            style={{ "--d": `${Math.min(n, 5) * 45}ms` } as CSSProperties}
          >
            <a href={href(home, item)}>
              <span className="n">{String(n + 1).padStart(2, "0")}</span>
              <div className="what">
                <span className="name">{item.name}</span>
                <span className="sum">{item.summary[i]}</span>
              </div>
              <span className="cat">{item.category[i]}</span>
              <span className="yr">{year(item, c)}</span>
              <Shot p={item} />
            </a>
          </li>
        ))}
      </ol>
      <h2 className="sub" data-reveal="up">
        {c.builds}
      </h2>
      <ul className="builds">
        {builds.map((item, idx) => (
          <li
            key={item.slug}
            data-reveal="up"
            style={{ "--d": `${idx * 55}ms` } as CSSProperties}
          >
            <a href={href(home, item)} target="_blank" rel="noopener">
              <span className="name">{item.name}</span>
              <span className="sum">{item.summary[i]}</span>
              <span className="yr">{year(item, c)}</span>
              <ArrowUpRight size={17} />
            </a>
          </li>
        ))}
      </ul>
    </section>
  );
}

function Detail({ p, i, c, home }: View & { p: Project }) {
  const at = documented.indexOf(p);
  const next = documented[(at + 1) % documented.length];
  const story = (
    [
      [c.challenge, p.challenge],
      [c.response, p.response],
      [c.outcome, p.outcome],
    ] as const
  ).filter(([, v]) => v);
  return (
    <article className="case">
      <div className={"case-head tint-" + p.slug}>
        <Back href={home + "work/"} label={c.all} />
        <h1 className="page-title">{p.name}</h1>
        <p className="summary">{p.summary[i]}</p>
        {p.slug === "scara" ? (
          <Arm c={c} />
        ) : (
          <div className="world-slot" data-world={["orbit", "helix", "wave", "grid"][at % 4]} />
        )}
        <dl className="facts">
          <div>
            <dt>{c.year}</dt>
            <dd>{year(p, c)}</dd>
          </div>
          <div>
            <dt>{c.roleLabel}</dt>
            <dd>{p.role[i]}</dd>
          </div>
          <div>
            <dt>{c.type}</dt>
            <dd>{p.category[i]}</dd>
          </div>
          {(p.url || p.repo) && (
            <div>
              <dt>{c.links}</dt>
              <dd>
                {p.url && (
                  <a href={p.url} target="_blank" rel="noopener">
                    {c.visit} <ArrowUpRight size={15} aria-hidden />
                  </a>
                )}
                {p.repo && (
                  <a href={p.repo} target="_blank" rel="noopener">
                    {c.source} <ArrowUpRight size={15} aria-hidden />
                  </a>
                )}
              </dd>
            </div>
          )}
        </dl>
      </div>
      <Shot p={p} eager />
      {p.detail && (
        <p className="lede" data-reveal="up">
          {p.detail[i]}
        </p>
      )}
      {story.length > 0 && (
        <section className="story">
          {story.map(([label, v], idx) => (
            <div
              key={label}
              data-reveal="up"
              style={{ "--d": `${idx * 80}ms` } as CSSProperties}
            >
              <h2>{label}</h2>
              <p>{v![i]}</p>
            </div>
          ))}
        </section>
      )}
      {p.highlights && (
        <section className="part" data-reveal="up">
          <h2>{c.highlights}</h2>
          <ol className="marks">
            {p.highlights.map((h) => (
              <li key={h[0]}>{h[i]}</li>
            ))}
          </ol>
        </section>
      )}
      {p.architecture && (
        <section className="part" data-reveal="up">
          <h2>{c.architecture}</h2>
          <dl className="table">
            {p.architecture.map((a) => (
              <div key={a.label[0]}>
                <dt>{a.label[i]}</dt>
                <dd>{a.detail[i]}</dd>
              </div>
            ))}
          </dl>
        </section>
      )}
      {p.gallery && (
        <section className="part" data-reveal="up">
          <h2>{c.gallery}</h2>
          <div className="gallery">
            {p.gallery.map((g) => (
              <figure key={g.src} data-reveal="curtain">
                <Image src={g.src} alt="" width={1440} height={900} />
                <figcaption>{g.caption[i]}</figcaption>
              </figure>
            ))}
          </div>
        </section>
      )}
      {p.decisions && (
        <section className="part" data-reveal="up">
          <h2>{c.decisions}</h2>
          <dl className="table">
            {p.decisions.map((d) => (
              <div key={d.title[0]}>
                <dt>{d.title[i]}</dt>
                <dd>{d.detail[i]}</dd>
              </div>
            ))}
          </dl>
        </section>
      )}
      <section className="part" data-reveal="up">
        <h2>{c.stack}</h2>
        <div className="tags">
          {p.stack.map((k) => (
            <span key={k}>{k}</span>
          ))}
        </div>
      </section>
      <a className="next-project" href={href(home, next)} data-reveal="up">
        <Shot p={next} />
        <div>
          {c.next}
          <span>
            {next.name}
          </span>
        </div>
        <ArrowRight />
      </a>
    </article>
  );
}
