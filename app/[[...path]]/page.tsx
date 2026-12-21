import type { CSSProperties } from "react";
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
type Section = "home" | "work" | "detail" | "about" | "teaching";

export const dynamicParams = false;

export function generateStaticParams() {
  return [[], ["id"]].flatMap((prefix) => [
    { path: prefix },
    { path: [...prefix, "work"] },
    { path: [...prefix, "about"] },
    { path: [...prefix, "teaching"] },
    ...documented.map((p) => ({ path: [...prefix, "work", p.slug] })),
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
  }

  return {
    i,
    section,
    index,
    c: copy[i],
    home: i ? "/id/" : "/",
    tail: rest.join("/") + (rest.length ? "/" : ""),
  };
}

export async function generateMetadata(props: Props) {
  const { i, section, index, c } = await route(props);
  const p = documented[index];
  if (section === "detail" && p) {
    return {
      title: p.name + " · Adi Haditya Nursyam",
      description: p.summary[i],
    };
  }
  if (section === "work") {
    return {
      title: c.all + " · Adi Haditya Nursyam",
      description: c.allIntro,
    };
  }
  if (section === "about") {
    return {
      title: ui.about[i] + " · Adi Haditya Nursyam",
      description: c.aboutIntro,
    };
  }
  if (section === "teaching") {
    return {
      title: c.teaching + " · Adi Haditya Nursyam",
      description: c.teachingIntro,
    };
  }
  return {
    title: c.role + " · Adi Haditya Nursyam",
    description: c.intro,
  };
}

const year = (p: Project, c: C) => p.year.replace("now", c.now);
const href = (home: string, p: Project) =>
  p.tier === "build" ? (p.url ?? p.repo ?? "#") : home + "work/" + p.slug + "/";

export default async function Page(props: Props) {
  const { i, section, index, c, home, tail } = await route(props);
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
      <header id="top">
        <a aria-label="Adi Haditya Nursyam" className="brand" href={home}>
          <Image src={logo} alt="" width={39} height={35} />
        </a>
        <nav>{links}</nav>
        <div className="lang">
          <a href={"/" + tail} aria-current={!i}>
            EN
          </a>
          <span>/</span>
          <a href={"/id/" + tail} aria-current={!!i}>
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
        ) : (
          <Home i={i} c={c} home={home} />
        )}
      </main>
      <footer
        className="block"
        id="contact"
        data-chapter={c.contact}
      >
        <div className="rule" data-reveal="rule" />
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
  parallax,
  vt = true,
}: {
  p: Project;
  eager?: boolean;
  parallax?: boolean;
  vt?: boolean;
}) {
  return (
    <div
      className={"shot " + p.slug}
      style={vt ? { viewTransitionName: p.slug } : undefined}
      data-parallax={parallax ? "" : undefined}
    >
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
  return (
    <>
      <section className="showcase" id="hero" data-chapter={c.selected}>
        <div className="identity">
          <h1>Adi Haditya Nursyam</h1>
          <p>{c.intro}</p>
        </div>
        <section id="work" aria-label={c.selected}>
          {featured.map((item) => (
            <a className="project" key={item.slug} href={href(home, item)}>
              <span style={{ viewTransitionName: "name-" + item.slug }}>
                {item.name}
              </span>
              <Shot p={item} />
            </a>
          ))}
        </section>
        <Model guide={c.rotate} collapse={c.collapse} expand={c.expand} />
      </section>
      <div className="strip">
        <span>
          <MapPin size={16} /> Bandung, Indonesia
        </span>
        <div />
        <a href="https://github.com/soezyxstt">
          GitHub <ArrowUpRight />
        </a>
        <a href="https://www.linkedin.com/in/adihnursyam/">
          LinkedIn <ArrowUpRight />
        </a>
      </div>

      <section
        className="block band-stone about"
        id="about"
        data-chapter={ui.about[i]}
      >
        <div className="rule" data-reveal="rule" />
        <div className="about-lead">
          <h2 data-reveal="up">{ui.about[i]}</h2>
          <figure className="portrait" data-reveal="curtain" data-parallax="">
            <Image
              src="/me_photo.jpeg"
              alt="Adi Haditya Nursyam"
              width={852}
              height={1516}
            />
          </figure>
        </div>
        <div className="bio" data-reveal="up" style={{ "--d": "90ms" } as CSSProperties}>
          {about.bio.map((b) => (
            <p key={b[0]}>{b[i]}</p>
          ))}
          <a className="primary section-link" href={home + "about/"}>
            {c.moreAbout}
            <ArrowRight size={17} />
          </a>
        </div>
        <dl className="facts" data-reveal="up" style={{ "--d": "120ms" } as CSSProperties}>
          {about.facts.map((f) => (
            <div key={f.label[0]}>
              <dt>{f.label[i]}</dt>
              <dd>{f.value[i]}</dd>
            </div>
          ))}
        </dl>
      </section>

      <section
        className="block more"
        id="more-work"
        data-chapter={c.work}
      >
        <div className="rule" data-reveal="rule" />
        <div className="heading">
          <h2 data-reveal="up">{c.work}</h2>
          <a
            className="primary"
            href={home + "work/"}
            data-reveal="up"
            style={{ "--d": "90ms" } as CSSProperties}
          >
            {c.seeAll} ({projects.length})
            <ArrowRight size={17} />
          </a>
        </div>
        <div className="grid grid-featured">
          {featured.map((item, idx) => (
            <a
              className="tile tile-lead"
              key={item.slug}
              href={href(home, item)}
              data-reveal="curtain"
              style={{ "--d": `${(idx % 2) * 80}ms` } as CSSProperties}
            >
              <Shot p={item} parallax vt={false} />
              <span>{item.name}</span>
              <small>
                {item.category[i]} · {year(item, c)}
              </small>
              <p className="tile-sum">{item.summary[i]}</p>
            </a>
          ))}
        </div>
        <div className="grid grid-more">
          {cases.map((item, idx) => (
            <a
              className="tile"
              key={item.slug}
              href={href(home, item)}
              data-reveal="curtain"
              style={{ "--d": `${(idx % 3) * 75}ms` } as CSSProperties}
            >
              <Shot p={item} parallax={idx < 2} />
              <span style={{ viewTransitionName: "name-" + item.slug }}>
                {item.name}
              </span>
              <small>
                {item.category[i]} · {year(item, c)}
              </small>
            </a>
          ))}
        </div>
      </section>

      <section
        className="block band-stone"
        id="teaching"
        data-chapter={c.teaching}
      >
        <div className="rule" data-reveal="rule" />
        <div className="heading">
          <h2 data-reveal="up">{c.teaching}</h2>
          <a
            className="primary"
            href={home + "teaching/"}
            data-reveal="up"
            style={{ "--d": "90ms" } as CSSProperties}
          >
            {c.moreTeaching}
            <ArrowRight size={17} />
          </a>
        </div>
        <div className="stats">
          <div data-reveal="up">
            <strong aria-label="100+">
              <span aria-hidden="true" data-count="100">
                100
              </span>
              <span aria-hidden="true" className="plus">
                +
              </span>
            </strong>
            {c.students}
          </div>
          <p data-reveal="up" style={{ "--d": "110ms" } as CSSProperties}>
            {c.lesson}
          </p>
        </div>
        <Testimonials />
      </section>
    </>
  );
}

function AboutPage({ i, c, home }: View) {
  return (
    <>
      <section
        className="page-head"
        id="profile"
        data-chapter={ui.about[i]}
      >
        <a className="crumb" href={home}>
          <ArrowLeft size={16} />
          {c.backHome}
        </a>
        <div className="about page-about">
          <div className="about-lead">
            <h1 className="page-title" data-reveal="up">
              {ui.about[i]}
            </h1>
            <figure className="portrait" data-reveal="curtain" data-parallax="">
              <Image
                src="/me_photo.jpeg"
                alt="Adi Haditya Nursyam"
                width={852}
                height={1516}
                priority
              />
            </figure>
          </div>
          <div className="bio" data-reveal="up" style={{ "--d": "90ms" } as CSSProperties}>
            {about.bio.map((b) => (
              <p key={b[0]}>{b[i]}</p>
            ))}
          </div>
          <dl className="facts" data-reveal="up" style={{ "--d": "120ms" } as CSSProperties}>
            {about.facts.map((f) => (
              <div key={f.label[0]}>
                <dt>{f.label[i]}</dt>
                <dd>{f.value[i]}</dd>
              </div>
            ))}
          </dl>
          <div className="skills" data-reveal="up" style={{ "--d": "160ms" } as CSSProperties}>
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
        className="block band-stone"
        id="experience"
        data-chapter={ui.experience[i]}
      >
        <div className="rule" data-reveal="rule" />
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
      <section
        className="page-head"
        id="overview"
        data-chapter={c.teaching}
      >
        <a className="crumb" href={home}>
          <ArrowLeft size={16} />
          {c.backHome}
        </a>
        <div className="lead">
          <h1 data-reveal="up">{c.teaching}</h1>
          <p data-reveal="up" style={{ "--d": "80ms" } as CSSProperties}>
            {c.teachingIntro}
          </p>
        </div>
        <div className="stats teaching-stats">
          <div data-reveal="up">
            <strong aria-label="100+">
              <span aria-hidden="true" data-count="100">
                100
              </span>
              <span aria-hidden="true" className="plus">
                +
              </span>
            </strong>
            {c.students}
          </div>
          <p data-reveal="up" style={{ "--d": "100ms" } as CSSProperties}>
            {c.lesson}
          </p>
        </div>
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
        className="block band-stone"
        id="courses"
        data-chapter={c.coursesTitle}
      >
        <div className="rule" data-reveal="rule" />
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
        <div className="rule" data-reveal="rule" />
        <h2 data-reveal="up">{c.testimonialsTitle}</h2>
        <Testimonials />
      </section>
    </>
  );
}

function Index({ i, c, home }: View) {
  return (
    <section className="index">
      <a className="crumb" href={home}>
        <ArrowLeft size={16} />
        {c.backHome}
      </a>
      <div className="lead">
        <h1 data-reveal="up">{c.all}</h1>
        <p data-reveal="up" style={{ "--d": "80ms" } as CSSProperties}>
          {c.allIntro}
        </p>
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
                <span
                  className="name"
                  style={{ viewTransitionName: "name-" + item.slug }}
                >
                  {item.name}
                </span>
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
    <article>
      <a className="crumb" href={home + "work/"}>
        <ArrowLeft size={17} />
        {c.all}
      </a>
      <h1 style={{ viewTransitionName: "name-" + p.slug }} data-reveal="up">
        {p.name}
      </h1>
      <p className="summary" data-reveal="up" style={{ "--d": "70ms" } as CSSProperties}>
        {p.summary[i]}
      </p>
      <dl className="facts" data-reveal="up" style={{ "--d": "110ms" } as CSSProperties}>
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
        <div>
          <dt>{c.links}</dt>
          <dd>
            {p.url && (
              <a href={p.url} target="_blank" rel="noopener">
                {c.visit} <ArrowUpRight size={15} />
              </a>
            )}
            {p.repo && (
              <a href={p.repo} target="_blank" rel="noopener">
                {c.source} <ArrowUpRight size={15} />
              </a>
            )}
          </dd>
        </div>
      </dl>
      <div data-reveal="curtain">
        <Shot p={p} eager parallax />
      </div>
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
          <span style={{ viewTransitionName: "name-" + next.slug }}>
            {next.name}
          </span>
        </div>
        <ArrowRight />
      </a>
    </article>
  );
}
