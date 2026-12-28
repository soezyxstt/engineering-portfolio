import type { CSSProperties, ReactNode } from "react";
import type { Metadata } from "next";
import Image from "next/image";
import {
  ArrowDown,
  ArrowUpRight,
  ArrowUp,
  ArrowLeft,
  ArrowRight,
  Download,
  MapPin,
} from "lucide-react";
import { projects, type Project } from "../projects";
import { copy } from "../copy";
import { about, teaching, ui } from "../about";
import { labs } from "../labs";
import ExperienceList from "../ExperienceList";
import SiteMenu from "../SiteMenu";
import { ArmControls, Compensation, Lab, LabLabels, Tags, TemplateName, Walk } from "../Panels";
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
        <a aria-label={"Adi Haditya Nursyam, " + (i ? "Beranda" : "Home")} className="brand" href={home}>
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
          <ArrowDown size={17} aria-hidden />
        </a>
        <SiteMenu open={c.openMenu} close={c.closeMenu}>
          {links}
        </SiteMenu>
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
      <footer
        id="contact"
        className="stop"
        data-chapter={c.contact}
        data-stop={"contact:" + LANGS[i]}
        data-tint="#bd3f14"
        data-dark=""
        style={{ "--len": 130 } as CSSProperties}
      >
        <div className="panel">
          <div className="inner">
            <h2 className="cast">{c.talk}</h2>
            <p>{c.invite}</p>
            <a className="mail" href="mailto:soezyxst@gmail.com">
              soezyxst@gmail.com <ArrowUpRight />
            </a>
            <div className="resumes">
              Resume (PDF)
              {resumes.map(({ language, href }) => (
                <a
                  key={language}
                  download
                  href={href}
                  hrefLang={language.toLowerCase()}
                  aria-label={(i ? "Unduh resume " : "Download resume ") + language + " (PDF)"}
                >
                  {language}
                  <Download size={15} aria-hidden />
                </a>
              ))}
            </div>
            <Social />
            <div className="end">
              © Adi Haditya Nursyam
              <a href="#top">
                {c.top}
                <ArrowUp size={16} aria-hidden />
              </a>
            </div>
          </div>
        </div>
      </footer>
    </>
  );
}

const Social = () => (
  <div className="social">
    <a href="https://github.com/soezyxstt">
      GitHub <ArrowUpRight size={15} aria-hidden />
    </a>
    <a href="https://www.linkedin.com/in/adihnursyam/">
      LinkedIn <ArrowUpRight size={15} aria-hidden />
    </a>
  </div>
);

type View = { i: number; c: C; home: string };

// The colour of the ground around each project
const TINTS: Record<string, string> = {
  zyx: "#d9e2f4",
  stemblocks: "#e4def0",
  tampiloka: "#cfe6d3",
  pamoka: "#ecd9b8",
  scara: "#f0c9b4",
};

/** One place on the walk: a stretch of page, and the text that stands in front of the scene. */
function Stop({
  id,
  chapter,
  at,
  view,
  side = "left",
  len = 74,
  tint,
  spin,
  mode,
  className = "",
  outside,
  children,
}: {
  id?: string;
  chapter?: string;
  /** Name of the place, or of several separated by spaces. See app/world/places.ts */
  at: string;
  view?: string;
  side?: "left" | "right" | "full";
  /** Length of the stretch in percent of the screen height: about one flick of the wheel per scene */
  len?: number;
  tint?: string;
  spin?: boolean;
  /** What the scene tells here, see app/world/system.ts */
  mode?: string;
  className?: string;
  /** Labels on the scene and pictures for browsers without WebGL */
  outside?: ReactNode;
  children: ReactNode;
}) {
  return (
    <section
      className={"stop " + className}
      id={id}
      data-chapter={chapter}
      data-stop={at}
      data-view={view}
      data-side={side}
      data-tint={tint}
      data-spin={spin ? "true" : undefined}
      data-mode={mode}
      style={{ "--len": len, "--tint": tint } as CSSProperties}
    >
      <div className="panel">
        <div className="inner">{children}</div>
      </div>
      {outside}
    </section>
  );
}

/** Only shown when there is no 3D world to stand in. */
const Still = ({ src, eager }: { src?: string; eager?: boolean }) =>
  src ? (
    <Image className="still" src={src} alt="" width={1440} height={900} loading={eager ? "eager" : "lazy"} />
  ) : null;

function Back({ href, label }: { href: string; label: string }) {
  return (
    <a className="crumb" href={href}>
      <ArrowLeft size={16} aria-hidden />
      {label}
    </a>
  );
}

function Facts({ items, i }: { items: readonly { label: readonly string[]; value: readonly string[] }[]; i: number }) {
  return (
    <dl className="facts">
      {items.map((f) => (
        <div key={f.label[0]}>
          <dt>{f.label[i]}</dt>
          <dd>{f.value[i]}</dd>
        </div>
      ))}
    </dl>
  );
}

// The students wrote in Indonesian; the English page shows a translation and says so.
const QUOTES = [
  {
    name: "Yomi Gita",
    from: ["Mechanical Engineering ’24", "Teknik Mesin ’24"],
    text: [
      "The material he teaches is easy to understand too :D. And Adi is super patient and super kind about teaching things slowly.",
      "Materi yang diajarin nya juga mudah buat dipahami :D. Di tambah kak Adi yang super sabar dan super baik buat ngajarin suatu hal pelan-pelan.",
    ],
  },
  {
    name: "Agatha",
    from: ["Geodetic Engineering ’25", "Teknik Geodesi ’25"],
    text: [
      "it actually made me braver about asking and learning, and in the end I understood... he really makes sure you actually learn, not just memorize problems and notes :D",
      "malah bikin aku lebih berani nanya belajar dan akhirnya paham... he really makes sure you actually learn, bukan cuma ngapalin soal dan catatan :D",
    ],
  },
] as const;

function Testimonials({ i }: { i: number }) {
  return (
    <div className="cards">
      {QUOTES.map((q) => (
        <blockquote key={q.name}>
          “{q.text[i]}”
          <cite>
            {q.name}{" "}
            <span>
              {q.from[i]}
              {!i && ", translated"}
            </span>
          </cite>
        </blockquote>
      ))}
    </div>
  );
}

const Arm = ({ c }: { c: C }) => (
  <ArmControls label={c.model} guide={c.draw} erase={c.erase} collapse={c.collapse} expand={c.expand} />
);

// The models that take turns in the StemBlocks scene
const MODELS: Record<string, readonly [en: string, id: string]> = {
  gyroscope: ["Gyroscope", "Giroskop"],
  carts: ["Coupled carts", "Kereta berpegas"],
  gears: ["Planetary gears", "Roda gigi planet"],
};

const labels = (slug: string, c: C) => (slug === "tampiloka" ? <TemplateName names={c.templates} /> : slug === "scara" ? <Tags count={1} /> : slug === "stemblocks" ? <Tags count={1} words={MODELS} /> : null);

const Loop = ({ c }: { c: C }) => (
  <>
    {c.loop.map((word, k) => (
      <span className="pin" data-pin={k} key={word} aria-hidden="true">
        {word}
      </span>
    ))}
    <Image className="still portrait" src="/me_photo.jpeg" alt="Adi Haditya Nursyam" width={852} height={1516} />
  </>
);

function Home({ i, c, home }: View) {
  const posts = postsFor(LANGS[i]).slice(0, 3);
  return (
    <>
      <Stop
        id="hero"
        chapter="Adi Haditya Nursyam"
        at="hero"
        side="full"
        len={74}
        className="hero"
        outside={<Still src="/arm.webp" eager />}
      >
        <h1 className="cast" aria-label="Adi Haditya Nursyam">
          {["Adi", "Haditya", "Nursyam"].map((word) => (
            <span key={word} aria-hidden="true">
              {word}
            </span>
          ))}
        </h1>
        <div className="foot">
          <div>
            <p className="intro">{c.intro}</p>
            <div className="social">
              <span>
                <MapPin size={15} aria-hidden /> Bandung, Indonesia
              </span>
              <Social />
            </div>
          </div>
          <Arm c={c} />
          <nav className="jumps" aria-label={c.selected}>
            {featured.map((p) => (
              <a key={p.slug} href={"#" + p.slug}>
                {p.name}
              </a>
            ))}
          </nav>
        </div>
      </Stop>

      {featured.map((p, k) => (
        <Stop
          key={p.slug}
          id={p.slug}
          chapter={p.name}
          at={p.slug}
          side={k % 2 ? "right" : "left"}
          tint={TINTS[p.slug]}
          len={78}
          className="project"
          outside={
            <>
              {labels(p.slug, c)}
              <Still src={p.image} />
            </>
          }
        >
          <h2>
            <a href={href(home, p)}>{p.name}</a>
          </h2>
          <p className="sum">{p.summary[i]}</p>
          <small>
            {p.category[i]}, {year(p, c)}
          </small>
          <a className="primary" data-open href={href(home, p)} aria-label={c.view + ": " + p.name}>
            {c.view}
            <ArrowRight size={17} aria-hidden />
          </a>
          {p.slug === "scara" && <Compensation label={c.compensation} />}
        </Stop>
      ))}

      <Stop id="more-work" chapter={c.more} at={cases.map((p) => p.slug).join(" ")} len={cases.length * 52 + 40}>
        <h2>{c.more}</h2>
        <Walk
          items={cases.map((p) => ({
            title: p.name,
            meta: p.category[i] + ", " + year(p, c),
            body: p.summary[i],
            href: href(home, p),
            cta: c.view,
          }))}
        />
        <a className="primary quiet" href={home + "work/"}>
          {c.seeAll}
          <ArrowRight size={17} aria-hidden />
        </a>
      </Stop>

      <Stop id="about" chapter={ui.about[i]} at="about" len={74} side="right" outside={<Loop c={c} />}>
        <h2>{ui.about[i]}</h2>
        <div className="bio">
          {about.bio.map((b) => (
            <p key={b[0]}>{b[i]}</p>
          ))}
        </div>
        <a className="primary" href={home + "about/"}>
          {c.moreAbout}
          <ArrowRight size={17} aria-hidden />
        </a>
      </Stop>

      <Stop id="teaching" chapter={c.teaching} at="count" len={74} outside={<Students c={c} />}>
        <h2>{c.teaching}</h2>
        <Taught c={c} />
        <a className="primary" href={home + "teaching/"}>
          {c.moreTeaching}
          <ArrowRight size={17} aria-hidden />
        </a>
      </Stop>

      <Stop id="lab" chapter={c.courses} at={labs.map((l) => l.place).join(" ")} len={labs.length * 46 + 40} outside={<LabLabels i={i} />}>
        <h2>{c.courses}</h2>
        <Lab i={i} more={c.moreCourses} topics={c.topics} />
      </Stop>

      <Stop id="testimonials" chapter={c.testimonialsTitle} at="street" len={80} side="right">
        <h2>{c.testimonialsTitle}</h2>
        <Testimonials i={i} />
      </Stop>

      {posts.length > 0 && (
        <Stop id="blog" chapter={c.blog} at="blog" len={78} outside={<Tags count={2} i={i} />}>
          <h2>{c.blog}</h2>
          <PostRows posts={posts} lang={LANGS[i]} c={c} />
          <a className="primary quiet" href={home + "blog/"}>
            {c.allPosts}
            <ArrowRight size={17} aria-hidden />
          </a>
        </Stop>
      )}
    </>
  );
}

/** What the solid 100+ counts */
const Students = ({ c }: { c: C }) => (
  <span className="pin" data-pin="0" aria-hidden="true">
    {c.students}
  </span>
);

const Taught = ({ c }: { c: C }) => (
  <>
    <p className="count cast">
      <strong>100+</strong> {c.students}
    </p>
    <p className="sum">{c.lesson}</p>
  </>
);

function AboutPage({ i, c, home }: View) {
  return (
    <>
      <Stop id="profile" chapter={ui.about[i]} at="about" len={80} outside={<Loop c={c} />}>
        <Back href={home} label={c.backHome} />
        <h1>{ui.about[i]}</h1>
        <div className="bio">
          {about.bio.map((b) => (
            <p key={b[0]}>{b[i]}</p>
          ))}
        </div>
      </Stop>
      <Stop id="skills" chapter={ui.skills[i]} at="about" view="0.75 0.12 1.05" len={80}>
        <h2>{ui.skills[i]}</h2>
        <div className="skills">
          {about.skills.map((k) => (
            <div key={k.label[0]}>
              <h3>{k.label[i]}</h3>
              <p>{k.items.join(", ")}</p>
            </div>
          ))}
        </div>
        <Facts items={about.facts} i={i} />
      </Stop>
      <ExperienceList
        entries={about.experience}
        i={i}
        title={ui.experience[i]}
        labels={{
          all: c.filterAll,
          software: c.filterSoftware,
          engineering: c.filterEngineering,
          teaching: c.filterTeaching,
          leadership: c.filterLeadership,
          now: c.now,
        }}
      />
    </>
  );
}

function TeachingPage({ i, c, home }: View) {
  return (
    <>
      <Stop id="overview" chapter={c.teaching} at="count" len={74} outside={<Students c={c} />}>
        <Back href={home} label={c.backHome} />
        <h1>{c.teaching}</h1>
        <p className="sum">{c.teachingIntro}</p>
      </Stop>
      <Stop id="classes" chapter={c.teachingHighlights} at="count" view="0.6 0.25 1.05" len={74}>
        <h2>{c.teachingHighlights}</h2>
        <Facts items={teaching.facts} i={i} />
      </Stop>
      <Stop id="courses" chapter={c.courses} at={labs.map((l) => l.place).join(" ")} len={labs.length * 52 + 40} outside={<LabLabels i={i} />}>
        <h2>{c.courses}</h2>
        <Lab i={i} more={c.moreCourses} topics={c.topics} />
      </Stop>
      <Stop id="testimonials" chapter={c.testimonialsTitle} at="street" len={80} side="right">
        <h2>{c.testimonialsTitle}</h2>
        <Testimonials i={i} />
      </Stop>
    </>
  );
}

function Index({ i, c, home }: View) {
  return (
    <>
      <Stop id="all" chapter={c.all} at="table" len={74} spin>
        <Back href={home} label={c.backHome} />
        <h1>{c.all}</h1>
        <p className="sum">{c.allIntro}</p>
      </Stop>
      <Stop id="projects" chapter={c.work} at={documented.map(() => "table").join(" ")} view="0 -0.12 1.12" len={documented.length * 42 + 40}>
        <Walk
          className="long"
          items={documented.map((p) => ({
            title: p.name,
            meta: p.category[i] + ", " + year(p, c),
            body: p.summary[i],
            href: href(home, p),
            cta: c.view,
          }))}
        />
      </Stop>
      <Stop id="builds" chapter={c.builds} at="table" view="0 0.5 0.95" len={74} spin>
        <h2>{c.builds}</h2>
        <ul className="builds">
          {builds.map((p) => (
            <li key={p.slug}>
              <a href={href(home, p)} target="_blank" rel="noopener">
                <span className="name">{p.name}</span>
                <ArrowUpRight size={17} aria-hidden />
                <span className="sum">{p.summary[i]}</span>
              </a>
            </li>
          ))}
        </ul>
      </Stop>
    </>
  );
}

const repeat = (n: number, s: string) => Array.from({ length: n }, () => s).join(" ");

// The numbers on the bars of the results scene, from the tests in projects.ts
const RESULTS: Record<string, readonly [en: string, id: string]> = {
  td: ["Tracking differentiator\n−38.7% error", "Tracking differentiator\nGalat −38,7%"],
  trapezoid: ["Trapezoidal motion\n−50.4% RMSE", "Gerak trapesium\nRMSE −50,4%"],
  gravity: ["Gravity compensation\n97.77 to 8.45 mm", "Kompensasi gravitasi\n97,77 ke 8,45 mm"],
  inertia: ["Inertia compensation\n+95.7% error", "Kompensasi inersia\nGalat +95,7%"],
};
function Detail({ p, i, c, home }: View & { p: Project }) {
  const next = documented[(documented.indexOf(p) + 1) % documented.length];
  const tint = TINTS[p.slug];
  const story = (
    [
      [c.challenge, p.challenge],
      [c.response, p.response],
      [c.outcome, p.outcome],
    ] as const
  ).flatMap(([title, v]) => (v ? [{ title, body: v[i] }] : []));
  const scara = p.slug === "scara";
  // The screenshot stands at the entrance. After it, the map of the system tells the rest.
  const map = "system:" + p.slug;
  const names = <Tags count={p.architecture?.length ?? 0} words={Object.fromEntries((p.architecture ?? []).map((a, k) => [String(k), a.label]))} i={i} />;

  return (
    <article>
      <Stop
        id="intro"
        chapter={p.name}
        at={scara ? "arm" : p.slug}
        tint={tint}
        len={80}
        outside={
          <>
            {labels(p.slug, c)}
            <Still src={p.image} eager />
          </>
        }
      >
        <Back href={home + "work/"} label={c.back} />
        <h1>{p.name}</h1>
        <p className="sum">{p.summary[i]}</p>
        {scara && <Arm c={c} />}
        <dl className="facts">
          <div>
            <dt>{c.year}</dt>
            <dd>{year(p, c)}</dd>
          </div>
          <div>
            <dt>{c.type}</dt>
            <dd>{p.category[i]}</dd>
          </div>
          <div>
            <dt>{c.roleLabel}</dt>
            <dd>{p.role[i]}</dd>
          </div>
          {(p.url || p.repo) && (
            <div>
              <dt>{c.links}</dt>
              <dd>
                {p.url && (
                  <a href={p.url} data-open target="_blank" rel="noopener">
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
      </Stop>

      {p.detail && (
        <Stop id="overview" chapter={c.overview} at={p.slug} view="screen" tint={tint} len={74} side="right">
          <p className="lede">{p.detail[i]}</p>
          {p.url && (
            <a className="primary" data-open href={p.url} target="_blank" rel="noopener">
              {c.visit}
              <ArrowUpRight size={17} aria-hidden />
            </a>
          )}
        </Stop>
      )}

      {story.length > 0 && (
        <Stop id="story" chapter={c.story} at={scara ? repeat(2, map) + " scara" : repeat(story.length, map)} mode="story" view={scara ? "0 0 0.9|0 0 1|0.42 0 1.06" : "0 0 0.9|0 0 1|0.3 0.06 1"} tint={tint} len={story.length * 60 + 40} outside={names}>
          <Walk items={story} className="story" />
          {scara && <Compensation label={c.compensation} />}
        </Stop>
      )}

      {p.architecture && (
        <Stop
          id="architecture"
          chapter={c.architecture}
          at={repeat(p.architecture.length, map)}
          mode="parts"
          view="0.1 -0.04 1.2|0 -0.04 1.2|0.08 -0.04 1.2|0 -0.04 1.2|0.05 -0.04 1.2"
          outside={names}
          tint={tint}
          len={p.architecture.length * 48 + 50}
        >
          <h2>{c.architecture}</h2>
          <Walk items={p.architecture.map((a) => ({ title: a.label[i], body: a.detail[i] }))} />
        </Stop>
      )}

      {p.gallery && (
        <Stop
          id="gallery"
          chapter={c.gallery}
          at={repeat(p.gallery.length, "gallery:" + p.slug)}
          tint={tint}
          len={p.gallery.length * 62 + 40}
          side="right"
          outside={p.gallery.map((g) => (
            <Still key={g.src} src={g.src} />
          ))}
        >
          <h2>{c.gallery}</h2>
          <Walk className="captions" items={p.gallery.map((g) => ({ title: g.caption[i] }))} />
        </Stop>
      )}

      {p.decisions && (
        <Stop id="decisions" chapter={c.decisions} at={scara ? repeat(3, map) + " results:scara" : repeat(p.decisions.length, map)} mode="decisions" view={scara ? "0.2 0 1.2|0 0.04 1.1|0.3 0 1.2|0 0 1" : "0.2 0 1.15|-0.1 0.02 1.15"} tint={tint} len={p.decisions.length * 50 + 40} outside={scara ? <Tags count={5} words={{ ...Object.fromEntries(p.architecture!.map((a, k) => [String(k), a.label])), ...RESULTS }} i={i} /> : names}>
          <h2>{c.decisions}</h2>
          <Walk items={p.decisions.map((d) => ({ title: d.title[i], body: d.detail[i] }))} />
        </Stop>
      )}

      <Stop id="stack" chapter={c.stack} at={map} mode="all" view="0.75 0.22 1" tint={tint} len={80} outside={names}>
        {p.highlights && (
          <>
            <h2>{c.highlights}</h2>
            <ul className="marks">
              {p.highlights.map((h) => (
                <li key={h[0]}>{h[i]}</li>
              ))}
            </ul>
          </>
        )}
        <h3>{c.stack}</h3>
        <p className="tags">{p.stack.join(", ")}</p>
      </Stop>

      <Stop id="next" chapter={c.next} at={next.slug} tint={TINTS[next.slug]} len={80} className="project" outside={<Still src={next.image} />}>
        <p>{c.next}</p>
        <h2>
          <a data-open href={href(home, next)}>
            {next.name}
          </a>
        </h2>
        <p className="sum">{next.summary[i]}</p>
        <a className="primary" href={href(home, next)} aria-label={c.view + ": " + next.name}>
          {c.view}
          <ArrowRight size={17} aria-hidden />
        </a>
      </Stop>
    </article>
  );
}
