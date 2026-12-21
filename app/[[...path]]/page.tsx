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
import { projects } from "../projects";
import { copy } from "../copy";
import Model from "../Model";
import logo from "../icon.svg";

const resumes = (["EN", "ID"] as const).map((language) => ({
  language,
  href: "/resume/Adi-Haditya-Nursyam-General-Resume-" + language + ".pdf",
}));

type Props = { params: Promise<{ path?: string[] }> };
export const dynamicParams = false;
export function generateStaticParams() {
  return [[], ["id"]].flatMap((prefix) => [
    { path: prefix },
    ...projects.map((p) => ({ path: [...prefix, "work", p.slug] })),
  ]);
}
async function route({ params }: Props) {
  const path = (await params).path ?? [],
    i = path[0] === "id" ? 1 : 0;
  const index = projects.findIndex((p) => p.slug === path.at(-1));
  return {
    i,
    index,
    c: copy[i],
    home: i ? "/id/" : "/",
    tail: index < 0 ? "" : "work/" + projects[index].slug + "/",
  };
}
export async function generateMetadata(props: Props) {
  const { i, index, c } = await route(props);
  return {
    title: (projects[index]?.name ?? c.role) + " · Adi Haditya Nursyam",
    description: projects[index]?.summary[i] ?? c.intro,
  };
}
export default async function Page(props: Props) {
  const { i, index, c, home, tail } = await route(props);
  const p = projects[index],
    next = projects[(index + 1) % projects.length];
  const links = (
    <>
      <a href={home + "#work"}>{c.work}</a>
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
        {!p ? (
          <>
            <section className="showcase">
              <div className="identity">
                <h1>Adi Haditya Nursyam</h1>
                <p>{c.intro}</p>
              </div>
              <section id="work" aria-label={c.selected}>
                {projects.map((item) => (
                  <a
                    className="project"
                    key={item.slug}
                    href={home + "work/" + item.slug + "/"}
                  >
                    <span style={{ viewTransitionName: "name-" + item.slug }}>
                      {item.name}
                    </span>
                    <div
                      className={"shot " + item.slug}
                      style={{ viewTransitionName: item.slug }}
                    >
                      <Image
                        src={item.image}
                        alt=""
                        width={1440}
                        height={900}
                      />
                    </div>
                  </a>
                ))}
              </section>
              <Model
                rotate={c.rotate}
                collapse={c.collapse}
                expand={c.expand}
              />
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
                  “Materi yang diajarin nya juga mudah buat dipahami :D. Di
                  tambah kak Adi yang super sabar dan super baik buat ngajarin
                  suatu hal pelan-pelan.”
                  <cite>
                    Yomi Gita <span>MS’24 / Bandung</span>
                  </cite>
                </blockquote>
                <blockquote>
                  “malah bikin aku lebih berani nanya belajar dan akhirnya
                  paham... he really makes sure you actually learn, bukan cuma
                  ngapalin soal dan catatan :D”
                  <cite>
                    Agatha <span>GD’25 / Bandung</span>
                  </cite>
                </blockquote>
              </div>
            </section>
          </>
        ) : (
          <article>
            <a href={home + "#work"}>
              <ArrowLeft size={17} />
              {c.back}
            </a>

            <h1 style={{ viewTransitionName: "name-" + p.slug }}>{p.name}</h1>
            <p>{p.summary[i]}</p>
            <div
              className={"shot " + p.slug}
              style={{ viewTransitionName: p.slug }}
            >
              <Image
                src={p.image}
                alt={p.name}
                width={1440}
                height={900}
                loading="eager"
              />
            </div>
            <p>{p.detail[i]}</p>
            <div className="tags">
              {p.stack.map((k) => (
                <span key={k}>{k}</span>
              ))}
            </div>
            <div className="actions">
              <a className="primary" href={p.url}>
                {p.slug === "scara" ? c.source : c.visit}
                <ArrowUpRight size={17} />
              </a>
            </div>
            <a className="next-project" href={home + "work/" + next.slug + "/"}>
              <div className="shot" style={{ viewTransitionName: next.slug }}>
                <Image src={next.image} alt="" width={1440} height={900} />
              </div>
              <div>
                {c.next}
                <span style={{ viewTransitionName: "name-" + next.slug }}>
                  {next.name}
                </span>
              </div>
              <ArrowRight />
            </a>
          </article>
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
