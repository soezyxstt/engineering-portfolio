"use client";

import { useEffect, useRef, useState, type CSSProperties, type ReactNode, type RefObject } from "react";
import { ArrowRight, ArrowUpRight, Eraser, Layers } from "lucide-react";
import type { Telemetry } from "./world/arm";
import type { L } from "./projects";
import { labs, labWords } from "./labs";

// The parts of a stop that talk to the scene next to it. They read events from the section
// they stand in and answer through its data attributes (see app/world/index.ts).

const stopOf = (ref: RefObject<HTMLElement | null>) => ref.current?.closest<HTMLElement>("[data-stop]") ?? null;

function useStop<D>(ref: RefObject<HTMLElement | null>, name: "stop:at" | "station:note", then: (d: D) => void) {
  const call = useRef(then);
  useEffect(() => {
    call.current = then;
  });
  useEffect(() => {
    const el = stopOf(ref);
    if (!el) return;
    const on = (e: Event) => call.current((e as CustomEvent<D>).detail);
    if (name === "stop:at" && el.dataset.at) call.current(Number(el.dataset.at) as D);
    el.addEventListener(name, on);
    return () => el.removeEventListener(name, on);
  }, [ref, name]);
}

const walkTo = (e: { currentTarget: HTMLElement }, k: number) => {
  const el = e.currentTarget.closest<HTMLElement>("[data-stop]");
  if (el) window.__world?.go(el, k);
};

/** On a phone the names stand in one line that slides along with the steps. */
function useStrip(ref: RefObject<HTMLOListElement | null>, at: number) {
  useEffect(() => {
    const ol = ref.current;
    const name = ol?.children[at]?.querySelector<HTMLElement>(".name");
    if (!ol || !name || ol.scrollWidth <= ol.clientWidth + 1) return;
    ol.scrollTo({ left: name.offsetLeft - parseFloat(getComputedStyle(ol).paddingLeft), behavior: "smooth" });
  }, [ref, at]);
}

export type WalkItem = {
  title: string;
  /** Small print under the title */
  meta?: string;
  body?: ReactNode;
  href?: string;
  external?: boolean;
  cta?: string;
};

/** A list where each item is a step in the world. The one the visitor stands at is open. */
export function Walk({ items, className = "" }: { items: readonly WalkItem[]; className?: string }) {
  const ref = useRef<HTMLOListElement>(null);
  const [at, setAt] = useState(0);
  useStop<number>(ref, "stop:at", setAt);
  useStrip(ref, at);
  return (
    <ol className={"walk " + className} ref={ref} style={{ "--n": items.length } as CSSProperties}>
      {items.map((v, k) => (
        <li key={v.title} data-current={k === at}>
          {v.href ? (
            <a className="name" data-open data-step={k} href={v.href} {...(v.external && { target: "_blank", rel: "noopener" })}>
              {v.title}
            </a>
          ) : (
            <button type="button" className="name" data-step={k} aria-current={k === at} onClick={(e) => walkTo(e, k)}>
              {v.title}
            </button>
          )}
          {(v.meta || v.body || v.cta) && (
            <div className="body">
              {v.meta && <small>{v.meta}</small>}
              {typeof v.body === "string" ? <p>{v.body}</p> : v.body}
              {v.href && v.cta && (
                <a className="primary" href={v.href} tabIndex={-1} aria-hidden="true" {...(v.external && { target: "_blank", rel: "noopener" })}>
                  {v.cta}
                  {v.external ? <ArrowUpRight size={17} aria-hidden /> : <ArrowRight size={17} aria-hidden />}
                </a>
              )}
            </div>
          )}
        </li>
      ))}
    </ol>
  );
}

type Labels = { labels?: readonly string[] };
/** Words and values that stand on the parts of a scene. The scene decides what they say. */
export function Tags({ count, words = {}, i }: { count: number; words?: Record<string, L>; i?: number }) {
  const ref = useRef<HTMLSpanElement>(null);
  const [tags, setTags] = useState<readonly string[]>([]);
  useStop<number>(ref, "stop:at", () => setTags([]));
  useStop<Labels>(ref, "station:note", (n) => {
    const now = n.labels ?? [];
    setTags((old) => (old.length === now.length && old.every((v, k) => v === now[k]) ? old : now));
  });
  return (
    <span ref={ref} className="tags3d" aria-hidden="true">
      {Array.from({ length: count }, (_, k) => {
        const id = i ?? (typeof document !== "undefined" && document.documentElement.lang === "id" ? 1 : 0);
        const v = tags[k] ?? "";
        return (
          <span className="pin tag" data-pin={k} key={k}>
            {words[v]?.[id] ?? (id ? v.replaceAll(".", ",") : v)}
          </span>
        );
      })}
    </span>
  );
}

type Topic = { topic?: number };
/** The name of the phenomenon above its model, and the words on its parts. */
export function LabLabels({ i }: { i: number }) {
  const ref = useRef<HTMLSpanElement>(null);
  const [at, setAt] = useState(0);
  const [topic, setTopic] = useState(0);
  useStop<number>(ref, "stop:at", setAt);
  useStop<Topic>(ref, "station:note", (n) => setTopic(n.topic ?? 0));
  return (
    <>
      <span ref={ref} className="pin title" data-pin="top" aria-hidden="true">
        {(labs[at]?.topics?.[topic] ?? labs[at])?.title[i]}
      </span>
      <Tags count={4} words={labWords} i={i} />
    </>
  );
}

/** One course after another. Each has its own scene, and one value to change or a few topics. */
export function Lab({ i, more, topics }: { i: number; more: string; topics: string }) {
  const ref = useRef<HTMLOListElement>(null);
  const [at, setAt] = useState(0);
  const [values, setValues] = useState<Record<number, number>>({});
  const [topic, setTopic] = useState(0);
  useStop<Topic>(ref, "station:note", (n) => n.topic !== undefined && setTopic(n.topic));
  useStop<number>(ref, "stop:at", (k) => {
    setAt(k);
    const el = stopOf(ref);
    if (!el) return;
    if (k in values) el.dataset.value = String(values[k]);
    else delete el.dataset.value;
  });
  useStrip(ref, at);
  const change = (k: number, v: number) => {
    setValues((o) => ({ ...o, [k]: v }));
    const el = stopOf(ref);
    if (el) el.dataset.value = String(v);
  };
  return (
    <ol className="walk lab" ref={ref} style={{ "--n": labs.length + 1 } as CSSProperties}>
      {labs.map((v, k) => (
        <li key={v.place} data-current={k === at}>
          <button type="button" className="name" data-step={k} aria-current={k === at} onClick={(e) => walkTo(e, k)}>
            {v.course[i]}
          </button>
          <div className="body">
            <h3 className="cast">{v.title[i]}</h3>
            {v.dial && (
              <label className="dial">
                <span>{v.dial[i]}</span>
                <input
                  type="range" min={0} max={1} step={v.steps ? 1 / v.steps : 0.01} value={values[k] ?? v.start}
                  onChange={(e) => change(k, Number(e.target.value))} tabIndex={k === at ? 0 : -1}
                />
              </label>
            )}
            {v.topics && (
              <div className="topics" role="group" aria-label={topics}>
                {v.topics.map((t, j) => (
                  <button
                    key={t.name[0]} type="button" aria-pressed={j === topic} tabIndex={k === at ? 0 : -1}
                    onClick={() => {
                      setTopic(j);
                      change(k, j / (v.topics!.length - 1));
                    }}
                  >
                    {t.name[i]}
                  </button>
                ))}
              </div>
            )}
          </div>
        </li>
      ))}
      <li className="more">{more}</li>
    </ol>
  );
}

export function ArmControls({ label, guide, expand, collapse, erase }: Record<"label" | "guide" | "expand" | "collapse" | "erase", string>) {
  const ref = useRef<HTMLDivElement>(null);
  const [apart, setApart] = useState(false);
  const [tel, setTel] = useState<Telemetry | null>(null);
  useStop<Telemetry>(ref, "station:note", (t) => "th1Deg" in t && setTel(t));
  return (
    <div className="controls" ref={ref} role="group" aria-label={label}>
      <span className="telemetry" aria-hidden="true">
        <span>θ1 {(tel?.th1Deg ?? 0).toFixed(1)}°</span>
        <span>θ2 {(tel?.th2Deg ?? 0).toFixed(1)}°</span>
        <span>x {Math.round(tel?.xMm ?? 0)} mm</span>
        <span>y {Math.round(tel?.yMm ?? 0)} mm</span>
      </span>
      <span className="hint">{guide}</span>
      <button type="button" onClick={() => window.__world?.clearInk()} disabled={!tel?.hasInk}>
        <Eraser size={15} aria-hidden />
        {erase}
      </button>
      <button
        type="button"
        aria-pressed={apart}
        onClick={() => {
          const el = stopOf(ref);
          if (el) el.dataset.apart = String(!apart);
          setApart(!apart);
        }}
      >
        <Layers size={15} aria-hidden />
        {apart ? collapse : expand}
      </button>
    </div>
  );
}

/** Gravity compensation on and off, next to the tilted robot. */
export function Compensation({ label }: { label: string }) {
  const ref = useRef<HTMLButtonElement>(null);
  const [on, setOn] = useState(false);
  useStop<{ on?: boolean }>(ref, "station:note", (n) => typeof n.on === "boolean" && setOn(n.on));
  return (
    <button
      ref={ref} type="button" role="switch" aria-checked={on} className="toggle"
      onClick={() => {
        const el = stopOf(ref);
        if (el) el.dataset.value = on ? "0" : "1";
        setOn(!on);
      }}
    >
      <span className="track" aria-hidden />
      {label}
    </button>
  );
}

/** The name of the template the blocks are showing. */
export function TemplateName({ names }: { names: readonly L[] | readonly string[] }) {
  const ref = useRef<HTMLSpanElement>(null);
  const [page, setPage] = useState(0);
  useStop<{ page?: number }>(ref, "station:note", (n) => typeof n.page === "number" && setPage(n.page));
  return (
    <span className="pin" data-pin="0" ref={ref} aria-hidden="true">
      {names[page] as string}
    </span>
  );
}
