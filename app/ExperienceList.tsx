"use client";

import { useState } from "react";
import type { L } from "./projects";

type Entry = {
  readonly period: string;
  readonly role: L;
  readonly org: string;
  readonly note: L;
  readonly kind: "software" | "engineering" | "teaching" | "leadership";
};

type Labels = {
  all: string;
  software: string;
  engineering: string;
  teaching: string;
  leadership: string;
  now: string;
};

export default function ExperienceList({
  entries,
  i,
  labels,
}: {
  entries: readonly Entry[];
  i: number;
  labels: Labels;
}) {
  const [filter, setFilter] = useState<"all" | Entry["kind"]>("all");
  const tabs: readonly { key: "all" | Entry["kind"]; label: string }[] = [
    { key: "all", label: labels.all },
    { key: "software", label: labels.software },
    { key: "engineering", label: labels.engineering },
    { key: "teaching", label: labels.teaching },
    { key: "leadership", label: labels.leadership },
  ];

  const visible =
    filter === "all" ? entries : entries.filter((e) => e.kind === filter);

  return (
    <>
      <div className="xp-tabs" role="tablist">
        {tabs.map((t) => (
          <button
            key={t.key}
            role="tab"
            type="button"
            aria-selected={filter === t.key}
            onClick={() => setFilter(t.key)}
          >
            {t.label}
          </button>
        ))}
      </div>
      <ol className="xp" key={filter}>
        {visible.map((e, idx) => (
          <li
            key={e.org + e.period}
            className="xp-item"
            style={{ "--d": `${idx * 45}ms` } as React.CSSProperties}
          >
            <span className="yr">{e.period.replace("now", labels.now)}</span>
            <div>
              <span className="role">{e.role[i]}</span>
              <span className="org">{e.org}</span>
            </div>
            <p>{e.note[i]}</p>
          </li>
        ))}
      </ol>
    </>
  );
}
