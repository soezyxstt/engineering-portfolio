import Image from "next/image";
import Link from "next/link";
import { ArrowRight, ArrowUpRight } from "lucide-react";
import profilePhoto from "@/public/me_photo.jpeg";
import { projects } from "@/data/portfolio";
import experience from "@/data/experience.json";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { FeaturedWorkIndex } from "@/components/home/FeaturedWorkIndex";
import { CapabilityMap } from "@/components/home/CapabilityMap";
import { recognition } from "@/data/recognition";

export default function Home() {
  const flagshipProject = projects.find((project) => project.slug === "scara-robot");

  const featuredSlugs = [
    "hmm-itb-platform",
    "tampiloka",
    "zyx-academy",
    "iam-itb",
    "pemira-platform",
    "mechanical-festival",
  ];
  const featuredProjects = featuredSlugs
    .map((slug) => projects.find((project) => project.slug === slug))
    .filter((project): project is (typeof projects)[number] => Boolean(project));

  const selectedExperience = experience.filter((entry) =>
    ["GUMELAR", "PLN Indonesia Power", "Himpunan Mahasiswa Mesin", "Forum Mahasiswa Garut"].some((name) =>
      entry.company.includes(name),
    ),
  );

  return (
    <>
      <section className="home-hero">
        <div className="hero-inner">
          <div className="hero-headline-row">
            <h1>I build software for systems that have to work.</h1>
          </div>

          <div className="hero-lower-row">
            <div className="hero-identity">
              <div className="hero-portrait">
                <Image
                  src={profilePhoto}
                  alt="Adi Haditya Nursyam"
                  placeholder="blur"
                  sizes="96px"
                  priority
                  className="hero-portrait-image"
                />
              </div>
              <p className="hero-statement">
                I&apos;m Adi, an engineer and founder building software, AI learning tools, and robotics that help students, teams, and organizations work better.
              </p>
            </div>
            <div className="hero-action-col">
              <div className="hero-actions">
                <Link href="/work" className="button button-primary">
                  Selected work <ArrowRight size={17} aria-hidden="true" />
                </Link>
              </div>
              <div className="hero-links" aria-label="Professional links">
                <a href="https://github.com/soezyxstt" target="_blank" rel="noopener noreferrer">
                  GitHub <ArrowUpRight size={14} aria-hidden="true" />
                </a>
                <a href="https://www.linkedin.com/in/adihnursyam/" target="_blank" rel="noopener noreferrer">
                  LinkedIn <ArrowUpRight size={14} aria-hidden="true" />
                </a>
                <a href="mailto:soezyxst@gmail.com">
                  Email <ArrowUpRight size={14} aria-hidden="true" />
                </a>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section id="selected-systems" className="page-section selected-systems">
        <SectionHeading
          title="Selected work"
          intro="Systems across software, robotics, and product engineering. Explore the challenge, my role, and the architecture behind each build."
        />

        {flagshipProject && flagshipProject.image ? (
          <article className="flagship-feature">
            <Link href={`/work/${flagshipProject.slug}`} className="flagship-feature-media" aria-label={`Open ${flagshipProject.title} case study`}>
              <Image
                src={flagshipProject.image}
                alt={`${flagshipProject.title} browser HMI preview`}
                fill
                priority
                sizes="(max-width: 900px) 100vw, 60vw"
                className="flagship-feature-image"
              />
            </Link>
            <div className="flagship-feature-copy">
              <p className="flagship-feature-meta">
                <span>{flagshipProject.year}</span>
                <span>{flagshipProject.role}</span>
              </p>
              <h3>
                <Link href={`/work/${flagshipProject.slug}`}>{flagshipProject.title}</Link>
              </h3>
              <p>{flagshipProject.summary}</p>
              <p className="flagship-feature-outcome">{flagshipProject.outcome}</p>
              <div className="website-showcase-links">
                <Link href={`/work/${flagshipProject.slug}`}>
                  Read case study <ArrowRight size={15} aria-hidden="true" />
                </Link>
                {flagshipProject.liveUrl ? (
                  <a href={flagshipProject.liveUrl} target="_blank" rel="noopener noreferrer">
                    Live HMI <ArrowUpRight size={15} aria-hidden="true" />
                  </a>
                ) : null}
                {flagshipProject.repoUrl ? (
                  <a href={flagshipProject.repoUrl} target="_blank" rel="noopener noreferrer">
                    Source <ArrowUpRight size={15} aria-hidden="true" />
                  </a>
                ) : null}
              </div>
            </div>
          </article>
        ) : null}

        <FeaturedWorkIndex projects={featuredProjects} />

        <div className="section-action">
          <Link href="/work" className="text-link">
            View all selected work <ArrowRight size={17} aria-hidden="true" />
          </Link>
        </div>
      </section>

      <section className="founder-spotlight">
        <div className="founder-spotlight-inner">
          <div className="founder-copy">
            <h2>Building an AI learning product means owning the knowledge system.</h2>
            <p>
              Zyx Academy connects structured content, assessment, spaced repetition, progress, and retrieval-backed tutoring. I lead product and engineering across full-stack application flows, relational and vector data, AI workflows, cloud infrastructure, and internal authoring systems.
            </p>
            <div className="founder-actions">
              <Link href="/work/zyx-academy" className="button button-primary">
                Read the Zyx case study <ArrowRight size={17} aria-hidden="true" />
              </Link>
              <a href="https://zyxacademy.com" target="_blank" rel="noopener noreferrer" className="text-link">
                Visit zyxacademy.com <ArrowUpRight size={16} aria-hidden="true" />
              </a>
            </div>
          </div>
          <div className="founder-visual">
            <Image
              src="/work/zyx/learning-loop.png"
              alt="Zyx Academy mastery map and personalized learning loop interface"
              width={1280}
              height={800}
              sizes="(max-width: 900px) 100vw, 48vw"
              className="founder-visual-image"
            />
          </div>
        </div>
      </section>

      <section className="page-section track-record-section">
        <div className="track-record-grid">
          <div className="track-record-main">
            <SectionHeading
              align="left"
              title="Experience & leadership"
              intro="Power-plant maintenance, robotics, digital infrastructure, and student leadership taught me to work with real constraints and consequences."
            />
            <div className="home-experience-list">
              {selectedExperience.map((entry) => {
                const role = entry.positions[0];
                return (
                  <article key={entry.company}>
                    <div className="home-experience-org">
                      <h3>{entry.company}</h3>
                      <p>{entry.location}</p>
                    </div>
                    <div className="home-experience-role">
                      <span className="home-experience-period">{role.period}</span>
                      <strong>{role.role}</strong>
                      <p>{role.glimpse}</p>
                    </div>
                  </article>
                );
              })}
            </div>
            <div className="section-action section-action-left">
              <Link href="/leadership" className="text-link">
                View the full experience record <ArrowRight size={17} aria-hidden="true" />
              </Link>
            </div>
          </div>

          <aside className="track-record-aside" aria-label="Recognition">
            <h2>Recognition</h2>
            <p className="track-record-aside-intro">Academic, robotics, and regional awards.</p>
            <div className="recognition-list">
              {recognition.map((item) => (
                <article key={item.title}>
                  <span className="recognition-date">{item.date}</span>
                  <h3>{item.title}</h3>
                  <strong>{item.issuer}</strong>
                  <p>{item.detail}</p>
                </article>
              ))}
            </div>
          </aside>
        </div>
      </section>

      <section className="page-section capability-section">
        <SectionHeading
          title="What I work with"
          intro="Capabilities spanning physical hardware, embedded control, digital products, and delivery."
        />
        <CapabilityMap />
      </section>

      <section className="page-section profile-section">
        <div className="profile-photo-wrap">
          <div className="profile-photo-frame">
            <Image
              src={profilePhoto}
              alt="Portrait of Adi Haditya Nursyam wearing an ITB engineering jacket"
              placeholder="blur"
              sizes="(max-width: 800px) 100vw, 44vw"
              className="profile-photo"
            />
          </div>
        </div>
        <div className="profile-copy">
          <h2>Software engineer by practice. Mechanical engineer by foundation.</h2>
          <p>
            I work across product architecture, frontend and backend development, data, AI workflows, and cloud infrastructure without losing sight of the physical systems and people the software serves.
          </p>
          <p>
            At Institut Teknologi Bandung, mechanics, computation, and experimental reasoning became the foundation. Zyx Academy, campus platforms, robotics, and industrial work turned it into a practice of translating complex requirements into practical products.
          </p>
          <div className="profile-facts">
            <div>
              <span>Institution</span>
              <strong>Institut Teknologi Bandung</strong>
            </div>
            <div>
              <span>Program</span>
              <strong>Mechanical Engineering (GPA 3.91 / 4.00)</strong>
            </div>
            <div>
              <span>Recognition</span>
              <strong>One of three Outstanding Students from the 2022 cohort</strong>
            </div>
            <div>
              <span>Academic work</span>
              <strong>Statics & computational thinking assistantships</strong>
            </div>
          </div>
          <Link href="/about" className="text-link">
            Read the full profile <ArrowRight size={17} aria-hidden="true" />
          </Link>
        </div>
      </section>
    </>
  );
}
