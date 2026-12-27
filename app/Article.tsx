import type { ComponentProps, ReactNode } from "react";
import * as runtime from "react/jsx-runtime";
import { evaluate } from "@mdx-js/mdx";
import remarkGfm from "remark-gfm";
import remarkMath from "remark-math";
import rehypeKatex from "rehype-katex";
import rehypeSlug from "rehype-slug";
import rehypeShiki from "@shikijs/rehype";
import "katex/dist/katex.min.css";
import ArmIK from "./ArmIK";
import * as ArmFigures from "./ArmFigures";
import * as AnnaFigures from "./AnnaFigures";

// Everything an article can use besides plain Markdown. Add new figures here.
const components = {
  ArmIK,
  ArmGeometry: ArmFigures.ArmGeometry,
  ArmSpeed: ArmFigures.ArmSpeed,
  ArmWorkspace: ArmFigures.ArmWorkspace,
  ArmPath: ArmFigures.ArmPath,
  ArmNoise: ArmFigures.ArmNoise,
  ArmResults: ArmFigures.ArmResults,
  ArmGravity: ArmFigures.ArmGravity,
  ArmLoop: ArmFigures.ArmLoop,
  AnnaLayers: AnnaFigures.AnnaLayers,
  AnnaMeta: AnnaFigures.AnnaMeta,
  AnnaSwarm: AnnaFigures.AnnaSwarm,
  AnnaOdds: AnnaFigures.AnnaOdds,
  Pair: ({ children }: { children: ReactNode }) => <div className="wide photos">{children}</div>,
  Figure({ src, alt, children, wide }: { src: string; alt: string; children?: ReactNode; wide?: boolean }) {
    return (
      <figure className={wide ? "wide" : undefined}>
        {/* eslint-disable-next-line @next/next/no-img-element -- size is unknown in Markdown */}
        <img src={src} alt={alt} loading="lazy" decoding="async" />
        {children && <figcaption>{children}</figcaption>}
      </figure>
    );
  },
  Note: ({ children }: { children: ReactNode }) => <aside className="note">{children}</aside>,
  table: (props: ComponentProps<"table">) => (
    <div className="scroll-x" tabIndex={0} role="region" aria-label="Table">
      <table {...props} />
    </div>
  ),
};

export type Heading = { id: string; text: string };
type Node = {
  type: string;
  tagName?: string;
  value?: string;
  properties?: Record<string, unknown>;
  children?: Node[];
};

const textOf = (n: Node): string =>
  n.value ?? (n.children ?? []).map(textOf).join("");

export async function renderArticle(source: string) {
  const headings: Heading[] = [];
  const collect = () => (tree: Node) => {
    for (const n of tree.children ?? []) {
      if (n.type === "element" && n.tagName === "h2") {
        headings.push({ id: String(n.properties?.id), text: textOf(n) });
      }
    }
  };
  // Long equations scroll sideways on phones, so they have to be reachable by keyboard
  const focusMath = () => function walk(n: Node) {
    const cls = n.properties?.className;
    if (Array.isArray(cls) && cls.includes("katex-display")) n.properties!.tabIndex = 0;
    else n.children?.forEach(walk);
  };
  const { default: Content } = await evaluate(source, {
    ...runtime,
    remarkPlugins: [remarkGfm, remarkMath],
    rehypePlugins: [
      rehypeSlug,
      collect,
      rehypeKatex,
      focusMath,
      [rehypeShiki, { theme: "github-light-high-contrast" }],
    ],
  });
  return { content: <Content components={components} />, headings };
}
