import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { ProjectCard } from "@/components/projects/ProjectCard";
import { SectionHeading } from "@/components/ui/SectionHeading";
import type { Project } from "@/data/portfolio";

type DisciplineLandingProps = {
  eyebrow: string;
  title: string;
  intro: string;
  statement: string;
  projects: Project[];
  capabilities: Array<{ title: string; detail: string }>;
};

export function DisciplineLanding({ eyebrow, title, intro, statement, projects, capabilities }: DisciplineLandingProps) {
  return (
    <>
      <section className="route-hero route-hero-discipline">
        <h1>{title}</h1>
        <div className="route-hero-grid">
          <p className="route-lead">{intro}</p>
          <p>{statement}</p>
        </div>
      </section>
      <section className="page-section discipline-work">
        <SectionHeading title={`Selected ${eyebrow.toLowerCase()} systems`} />
        <div className="website-showcase-grid">
          {projects.map((project, index) => (
            <ProjectCard key={project.slug} project={project} index={index + 1} large={index === 0} />
          ))}
        </div>
      </section>
      <section className="page-section discipline-capabilities">
        <SectionHeading title="Capabilities" />
        <div className="principle-grid">
          {capabilities.map((capability) => (
            <article key={capability.title}>
              <h3>{capability.title}</h3>
              <p>{capability.detail}</p>
            </article>
          ))}
        </div>
        <div className="section-action"><Link href="/work" className="text-link">Browse the complete portfolio <ArrowRight size={17} /></Link></div>
      </section>
    </>
  );
}
