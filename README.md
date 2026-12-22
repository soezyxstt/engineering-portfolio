# Adi Haditya Nursyam

Static Next.js portfolio and blog. Run `bun install --frozen-lockfile`, then `bun run dev`. Check with `bun run lint` and `bun run build`. Publish the contents of `out/` on a static host that serves directory indexes. No application server or environment variables are required.

- English lives at `/` and Indonesian at `/id/`.
- Edit interface strings in `app/copy.ts` and projects in `app/projects.ts`. English comes first in each pair. Use unique lowercase slugs.
- `app/swarm.ts` moves the 28 sculptures. A page gives them a place by adding an element with `data-world="ring | grid | wave | helix | orbit"`; they fly between those places on scroll and keep clear of the text selected by `TEXT`. It also draws the iris between pages, which `app/Motion.tsx` starts.
- `app/world3d.ts` draws the SCARA arm over `data-world="arm"`. `public/arm.webp` replaces the arm in browsers without WebGL.
- Logo options are in `design/logos.svg`. The active mark is `app/icon.svg`. `public/og.jpg` is the link preview.

## Writing an article

```sh
bun run post "Judul artikel"             # Indonesian
bun run post "Article title" --lang en   # English
```

This creates `content/blog/<slug>/id.mdx` (or `en.mdx`) as a draft. Run `bun run dev` and open the address it prints. Drafts show up only there. Remove `draft: true` to publish with the next build.

To translate an article, put both files in the same folder. An article in one language is still listed on the other index and marked with its language.

| Front matter | |
| --- | --- |
| `title`, `description`, `date` | Required. Dates are `YYYY-MM-DD`. |
| `updated`, `tags`, `cover` | Optional. `cover` is a path such as `/blog/<slug>/cover.webp`. |
| `draft` | `true` keeps the article out of the build. |

The body is Markdown with tables, `$inline$` and `$$block$$` math, and highlighted code. Put images in `public/blog/<slug>/`. In MDX, write a literal `{` or `<` as `\{` or `\<`. These components are available without importing anything:

```mdx
<Figure src="/blog/my-post/photo.webp" alt="What it shows" wide>Caption</Figure>
<Note>A short aside.</Note>
<ArmIK lang="en" />
```

Add new interactive figures as client components and register them in `app/Article.tsx`. The article list, sitemap and RSS feeds (`/feed.xml`, `/id/feed.xml`) update on build.
