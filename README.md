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
<Pair>
<Figure src="/blog/my-post/a.webp" alt="First picture">Left caption</Figure>
<Figure src="/blog/my-post/b.webp" alt="Second picture">Right caption</Figure>
</Pair>
```

The two-link arm article also has its own figures. Each takes `lang="en"` or `lang="id"`, and all but `ArmIK` take a caption: `<ArmPath lang="en">Caption</ArmPath>`.

| Component | Shows |
| --- | --- |
| `ArmIK` | Drag a target and the arm follows. Interactive. |
| `ArmGeometry` | Forward and inverse geometry, side by side. |
| `ArmSpeed` | Elbow speed needed near the edge of reach. Interactive. |
| `ArmWorkspace` | Reachable area and the detour around its hole. |
| `ArmPath` | Straight path against steady joint rotation. Interactive. |
| `ArmLoop` | The steps of one control cycle. |
| `ArmNoise` | Speed estimates from a noisy sensor, simulated. Interactive. |
| `ArmGravity` | Measured final error by tilt angle. Interactive. |
| `ArmResults` | Measured error with each control feature off and on. Interactive. |

To add a figure:

1. Write it as a client component, like the ones in `app/ArmFigures.tsx`, and register it in `app/Article.tsx`.
2. Wrap it in `<figure className="wide">` with a `.fig` box inside. The styles for keys, sliders, switches and readouts are under "Figures drawn for an article" in `app/globals.css`, and the sculptures keep clear of `.fig`.
3. Round computed SVG coordinates. Otherwise the server and browser can write different values and React reports a mismatch.

The article list, sitemap and RSS feeds (`/feed.xml`, `/id/feed.xml`) update on build.

## Deploying

adihnursyam.com runs on Cloudflare as static files from `out/`, set up in `wrangler.jsonc`. Merging to `main` only runs lint and build in CI. To update the live site, sign in once with `bunx wrangler@4 login`, then:

```sh
bun run build
bunx wrangler@4 deploy
```

`bunx wrangler@4 rollback` returns to the previous version.
