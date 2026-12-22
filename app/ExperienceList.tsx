"use client";

import { useState } from "react";
import { Walk } from "./Panels";
import type { L } from "./projects";

type Kind = "software" | "engineering" | "teaching" | "leadership";
type Entry = {
  readonly period: string;
  readonly role: L;
  readonly org: string;
  readonly note: L;
  readonly kind: Kind;
};

// Work he did stands at its project, the rest at a scene of the same field
const PLACES: Record<string, string> = {
  "Zyx Academy": "zyx",
  "Pamoka Garut": "pamoka",
  "IAM ITB": "iam-itb",
  "HMM ITB": "hmm-itb-platform",
  "PLN Indonesia Power (Cilegon)": "lab:beam",
  "Unit Robotika ITB": "lab:crank",
  "Excelsis Learning Center": "lab:phase",
  "Forum Mahasiswa Garut ITB": "count",
  Gumelar: "street",
};

export default function ExperienceList({
  entries,
  i,
  title,
  labels,
}: {
  entries: readonly Entry[];
  i: number;
  title: string;
  labels: Record<"all" | Kind | "now", string>;
}) {
  const [filter, setFilter] = useState<"all" | Kind>("all");
  const visible = filter === "all" ? entries : entries.filter((e) => e.kind === filter);
  return (
    <section
      className="stop" id="experience" data-chapter={title} data-side="left"
      data-stop={visible.map((e) => PLACES[e.org] ?? "about").join(" ")}
      style={{ "--len": visible.length * 58 + 40 } as React.CSSProperties}
    >
      <div className="panel">
        <div className="inner">
          <h2>{title}</h2>
          <div className="xp-tabs" role="group" aria-label={title}>
            {(["all", "software", "engineering", "teaching", "leadership"] as const).map((k) => (
              <button key={k} type="button" aria-pressed={filter === k} onClick={() => setFilter(k)}>
                {labels[k]}
              </button>
            ))}
          </div>
          <Walk
            key={filter}
            className="xp"
            items={visible.map((e) => ({
              title: e.org,
              meta: e.role[i] + ", " + e.period.replace("now", labels.now),
              body: e.note[i],
            }))}
          />
        </div>
      </div>
    </section>
  );
}
