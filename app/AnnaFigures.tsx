"use client";

import { useState, type ReactNode } from "react";

// Figures for the article about Anna's Archive.
// Swarm counts: ATor README, read on 27 December 2026. Terabytes: a Meta message of 11 April 2024,
// unsealed in Kadrey v. Meta. AnnaLayers is a simplified model and AnnaOdds is a calculation.

type Lang = "en" | "id";
type P = { lang?: Lang; children?: ReactNode };

const num = (v: number, lang: Lang, d = 0) =>
  v.toLocaleString(lang, { minimumFractionDigits: d, maximumFractionDigits: d });

const Caption = ({ children }: { children?: ReactNode }) =>
  children ? <figcaption>{children}</figcaption> : null;

// ------------------------------------------------------------------ what each layer carries

export function AnnaLayers({ lang = "en", children }: P) {
  const [i, setI] = useState(0);
  const w =
    lang === "id"
      ? {
          group: "Bagian yang hilang",
          head: ["Kebutuhan", "Yang terjadi"],
          needs: ["Membuka situs", "Mencari judul", "Mengambil berkas lewat torrent"],
          cases: [
            ["Semua aktif", "Bisa", "Bisa", "Bisa"],
            ["Domain dicabut", "Bisa setelah tahu alamat baru", "Bisa lewat alamat baru", "Bisa"],
            ["Server terkunci", "Tidak bisa", "Tidak bisa, kecuali indeksnya dibangun ulang", "Bisa selama masih ada seeder"],
            ["Seeder habis", "Bisa", "Bisa", "Tidak bisa"],
          ],
        }
      : {
          group: "The part that is lost",
          head: ["Need", "What happens"],
          needs: ["Opening the site", "Searching for a title", "Fetching files by torrent"],
          cases: [
            ["All running", "Works", "Works", "Works"],
            ["Domain revoked", "Works once the new address is known", "Works at the new address", "Works"],
            ["Servers locked", "Fails", "Fails, unless the index is rebuilt", "Works while seeders remain"],
            ["No seeders left", "Works", "Works", "Fails"],
          ],
        };
  return (
    <figure className="wide">
      <div className="fig">
        <div className="switch" role="group" aria-label={w.group}>
          {w.cases.map(([name], k) => (
            <button type="button" key={name} aria-pressed={k === i} onClick={() => setI(k)}>{name}</button>
          ))}
        </div>
        <div className="scroll-x" tabIndex={0} role="region" aria-label={w.cases[i][0]} aria-live="polite">
          <table>
            <thead><tr>{w.head.map((h) => <th key={h}>{h}</th>)}</tr></thead>
            <tbody>
              {w.needs.map((need, k) => (
                <tr key={need}><td>{need}</td><td><b>{w.cases[i][k + 1]}</b></td></tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
      <Caption>{children}</Caption>
    </figure>
  );
}

// ------------------------------------------------------------------ Meta's download

const META = [["Internet Archive", 46, 126], ["Z-Library", 25.7, 54], ["LibGen", 10, 10]] as const;

export function AnnaMeta({ lang = "en", children }: P) {
  const of = lang === "id" ? "dari" : "of";
  return (
    <figure className="wide">
      <div className="fig bars">
        {META.map(([name, got, all]) => (
          <div key={name}>
            <span>{name}</span>
            <div>
              <i className="hot" style={{ width: `${((got / all) * 62).toFixed(2)}%` }} />
              <b>{num((got / all) * 100, lang)}% ({num(got, lang, got % 1 ? 1 : 0)} {of} {all} TB)</b>
            </div>
          </div>
        ))}
      </div>
      <Caption>{children}</Caption>
    </figure>
  );
}

// ------------------------------------------------------------------ seeders after the shutdown

const SWARM = [6390, 7194, 9196, 2606];
const TOTAL = 25386;

export function AnnaSwarm({ lang = "en", children }: P) {
  const rows = lang === "id"
    ? ["Tidak ada seeder", "1 sampai 2 seeder", "3 sampai 5 seeder", "Lebih dari 5 seeder"]
    : ["No seeders", "1 to 2 seeders", "3 to 5 seeders", "More than 5 seeders"];
  return (
    <figure className="wide">
      <div className="fig bars">
        {SWARM.map((n, i) => (
          <div key={rows[i]}>
            <span>{rows[i]}</span>
            <div>
              <i className={i < 3 ? "hot" : ""} style={{ width: `${((n / SWARM[2]) * 62).toFixed(2)}%` }} />
              <b>{num(n, lang)} ({num((n / TOTAL) * 100, lang)}%)</b>
            </div>
          </div>
        ))}
      </div>
      <Caption>{children}</Caption>
    </figure>
  );
}

// ------------------------------------------------------------------ copies against loss

const SHARED = 0.1;

export function AnnaOdds({ lang = "en", children }: P) {
  const [n, setN] = useState(2);
  const [p, setP] = useState(30);
  const [shared, setShared] = useState(false);
  const w =
    lang === "id"
      ? { n: "Jumlah salinan", p: "Peluang satu salinan hilang", mode: "Hubungan antarsalinan", apart: "Pengelola terpisah", one: "Satu pengelola", odds: "Peluang semua salinan hilang", lost: `Perkiraan torrent yang hilang dari ${num(TOTAL, lang)}` }
      : { n: "Copies", p: "Chance of losing one copy", mode: "How the copies relate", apart: "Separate keepers", one: "One keeper", odds: "Chance of losing every copy", lost: `Expected torrents lost out of ${num(TOTAL, lang)}` };
  const alone = (p / 100) ** n;
  const all = shared ? SHARED + (1 - SHARED) * alone : alone;
  const pct = all * 100;
  return (
    <figure className="wide">
      <div className="fig">
        <div className="switch" role="group" aria-label={w.mode}>
          <button type="button" aria-pressed={!shared} onClick={() => setShared(false)}>{w.apart}</button>
          <button type="button" aria-pressed={shared} onClick={() => setShared(true)}>{w.one}</button>
        </div>
        <label className="slide">
          <span>{w.n}</span>
          <input type="range" min={1} max={10} value={n} onChange={(e) => setN(+e.target.value)} />
          <b>{n}</b>
        </label>
        <label className="slide">
          <span>{w.p}</span>
          <input type="range" min={5} max={90} step={5} value={p} onChange={(e) => setP(+e.target.value)} />
          <b>{p}%</b>
        </label>
        <div className="bars" aria-live="polite">
          <div>
            <span>{w.odds}</span>
            <div><i className="hot" style={{ width: `${(pct * 0.75).toFixed(2)}%` }} /><b>{pct < 0.01 ? `< ${num(0.01, lang, 2)}` : num(pct, lang, 2)}%</b></div>
          </div>
        </div>
        <div className="readout"><span>{w.lost}: <b>{num(all * TOTAL, lang)}</b></span></div>
      </div>
      <Caption>{children}</Caption>
    </figure>
  );
}
