// bun run post "Article title" [--lang en|id] [--slug my-slug]
import fs from "node:fs";
import path from "node:path";
import { parseArgs } from "node:util";

const { values, positionals } = parseArgs({
  allowPositionals: true,
  options: { lang: { type: "string", default: "id" }, slug: { type: "string" } },
});
const title = positionals.join(" ").trim();
const { lang } = values;
if (!title || !["en", "id"].includes(lang)) {
  console.error('Usage: bun run post "Article title" [--lang en|id] [--slug my-slug]');
  process.exit(1);
}
const slug = (values.slug ?? title)
  .normalize("NFKD")
  .toLowerCase()
  .replace(/[^a-z0-9\s-]/g, "")
  .trim()
  .replace(/[\s-]+/g, "-");
if (!slug) {
  console.error("The title has no usable letters. Pass --slug my-slug.");
  process.exit(1);
}
const file = path.join("content", "blog", slug, lang + ".mdx");
if (fs.existsSync(file)) {
  console.error(file + " already exists.");
  process.exit(1);
}
const now = new Date();
const today = [now.getFullYear(), now.getMonth() + 1, now.getDate()]
  .map((n) => String(n).padStart(2, "0"))
  .join("-");
const hint =
  lang === "id"
    ? ["Satu atau dua kalimat ringkasan.", "Tulis pembukanya di sini.", "Subjudul pertama"]
    : ["One or two sentences that sum it up.", "Write the opening here.", "First heading"];
fs.mkdirSync(path.dirname(file), { recursive: true });
fs.writeFileSync(
  file,
  `---
title: ${JSON.stringify(title)}
description: ${JSON.stringify(hint[0])}
date: ${today}
tags: []
draft: true
---

${hint[1]}

## ${hint[2]}
`,
);
console.log(`Created ${file}
Preview: bun run dev, then open http://localhost:3000${lang === "id" ? "/id" : ""}/blog/${slug}/
Publish: remove "draft: true"`);
