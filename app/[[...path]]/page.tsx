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
import { about, ui } from "../about";
import Model from "../Model";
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
export const dynamicParams = false;
export function generateStaticParams() {
  return [[], ["id"]].flatMap((prefix) => [
    { path: prefix },
    { path: [...prefix, "work"] },
    ...documented.map((p) => ({ path: [...prefix, "work", p.slug] })),
  ]);
}
async function route({ params }: Props) {
  const path = (await params).path ?? [],
    i = path[0] === "id" ? 1 : 0;
  const rest = path.slice(i);
  const index =
    rest.length === 2 ? documented.findIndex((p) => p.slug === rest[1]) : -1;
  return {
    i,
    index,
    list: rest.length === 1,
    c: copy[i],
    home: i ? "/id/" : "/",
    tail: rest.join("/") + (rest.length ? "/" : ""),
  };
}
export async function generateMetadata(props: Props) {
  const { i, index, list, c } = await route(props);
  const p = documented[index];
  return {
    title:
      (p?.name ?? (list ? c.all : c.role)) + " · Adi Haditya Nursyam",
    description: p?.summary[i] ?? (list ? c.allIntro : c.intro),
  };
}

const year = (p: Project, c: C) => p.year.replace("now", c.now);
const href = (home: string, p: Project) =>
  p.tier === "build" ? (p.url ?? p.repo ?? "#") : home + "work/" + p.slug + "/";

export default async function Page(props: Props) {
  const { i, index, list, c, home, tail } = await route(props);
  const p = documented[index];
  const links = (
    <>
      <a href={home + "work/"}>{c.work}</a>
      <a href={home + "#about"}>{ui.about[i]}</a>
      <a href={home + "#teaching"}>{c.teaching}</a>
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
        {p ? (
          <Detail p={p} i={i} c={c} home={home} />
        ) : list ? (
          <Index i={i} c={c} home={home} />
        ) : (
          <Home i={i} c={c} home={home} />
        )}
      </main>
      <footer className="block" id="contact">
        <h2>{c.talk}</h2>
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

function Shot({ p, eager }: { p: Project; eager?: boolean }) {
  return (
    <div className={"shot " + p.slug} style={{ viewTransitionName: p.slug }}>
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

function Home({ i, c, home }: View) {
  return (
    <>
      <section className="showcase">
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
        <Model rotate={c.rotate} collapse={c.collapse} expand={c.expand} />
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
      <section className="block about" id="about">
        <div className="about-lead">
          <h2>{ui.about[i]}</h2>
          <figure className="portrait">
            <Image
              src="/me_photo.jpeg"
              alt="Adi Haditya Nursyam"
              width={852}
              height={1516}
            />
          </figure>
        </div>
        <div className="bio">
          {about.bio.map((b) => (
            <p key={b[0]}>{b[i]}</p>
          ))}
        </div>
        <dl className="facts">
          {about.facts.map((f) => (
            <div key={f.label[0]}>
              <dt>{f.label[i]}</dt>
              <dd>{f.value[i]}</dd>
            </div>
          ))}
        </dl>
        <div className="skills">
          {about.skills.map((k) => (
            <div key={k.label[0]}>
              <h3>{k.label[i]}</h3>
              <p>{k.items.join(", ")}</p>
            </div>
          ))}
        </div>
      </section>
      <section className="block more">
        <div className="heading">
          <h2>{c.more}</h2>
          <a className="primary" href={home + "work/"}>
            {c.seeAll} ({projects.length})
            <ArrowRight size={17} />
          </a>
        </div>
        <div className="grid">
          {cases.map((item) => (
            <a className="tile" key={item.slug} href={href(home, item)}>
              <Shot p={item} />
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
      <section className="block" id="experience">
        <h2>{ui.experience[i]}</h2>
        <ol className="xp">
          {about.experience.map((e) => (
            <li key={e.org + e.period}>
              <span className="yr">{e.period.replace("now", c.now)}</span>
              <div>
                <span className="role">{e.role[i]}</span>
                <span className="org">{e.org}</span>
              </div>
              <p>{e.note[i]}</p>
            </li>
          ))}
        </ol>
      </section>
      <section className="block" id="teaching">
        <h2>{c.teaching}</h2>
        <div className="stats">
          <div>
            <strong aria-label="100+">
              <span aria-hidden="true">100</span>
              <span aria-hidden="true">+</span>
            </strong>
            {c.students}
          </div>
          <p>{c.lesson}</p>
        </div>
        <div className="cards" lang="id">
          <blockquote>
            “Materi yang diajarin nya juga mudah buat dipahami :D. Di tambah kak
            Adi yang super sabar dan super baik buat ngajarin suatu hal
            pelan-pelan.”
            <cite>
              Yomi Gita <span>MS’24 / Bandung</span>
            </cite>
          </blockquote>
          <blockquote>
            “malah bikin aku lebih berani nanya belajar dan akhirnya paham... he
            really makes sure you actually learn, bukan cuma ngapalin soal dan
            catatan :D”
            <cite>
              Agatha <span>GD’25 / Bandung</span>
            </cite>
          </blockquote>
        </div>
      </section>
    </>
  );
}

function Index({ i, c, home }: View) {
  return (
    <section className="index">
      <div className="lead">
        <h1>{c.all}</h1>
        <p>{c.allIntro}</p>
      </div>
      <ol className="rows">
        {documented.map((item, n) => (
          <li key={item.slug}>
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
      <h2 className="sub">{c.builds}</h2>
      <ul className="builds">
        {builds.map((item) => (
          <li key={item.slug}>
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
      <a href={home + "work/"}>
        <ArrowLeft size={17} />
        {c.all}
      </a>
      <h1 style={{ viewTransitionName: "name-" + p.slug }}>{p.name}</h1>
      <p className="summary">{p.summary[i]}</p>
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
        <div>
          <dt>{c.links}</dt>
          <dd>
            {p.url && (
              <a href={p.url}>
                {c.visit} <ArrowUpRight size={15} />
              </a>
            )}
            {p.repo && (
              <a href={p.repo}>
                {c.source} <ArrowUpRight size={15} />
              </a>
            )}
          </dd>
        </div>
      </dl>
      <Shot p={p} eager />
      {p.detail && <p className="lede">{p.detail[i]}</p>}
      {story.length > 0 && (
        <section className="story">
          {story.map(([label, v]) => (
            <div key={label}>
              <h2>{label}</h2>
              <p>{v![i]}</p>
            </div>
          ))}
        </section>
      )}
      {p.highlights && (
        <section className="part">
          <h2>{c.highlights}</h2>
          <ol className="marks">
            {p.highlights.map((h) => (
              <li key={h[0]}>{h[i]}</li>
            ))}
          </ol>
        </section>
      )}
      {p.architecture && (
        <section className="part">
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
        <section className="part">
          <h2>{c.gallery}</h2>
          <div className="gallery">
            {p.gallery.map((g) => (
              <figure key={g.src}>
                <Image src={g.src} alt="" width={1440} height={900} />
                <figcaption>{g.caption[i]}</figcaption>
              </figure>
            ))}
          </div>
        </section>
      )}
      {p.decisions && (
        <section className="part">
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
      <section className="part">
        <h2>{c.stack}</h2>
        <div className="tags">
          {p.stack.map((k) => (
            <span key={k}>{k}</span>
          ))}
        </div>
      </section>
      <a className="next-project" href={href(home, next)}>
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
