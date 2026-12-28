# Adi Haditya Nursyam

Static Next.js portfolio and blog. Run `bun install --frozen-lockfile`, then `bun run dev`. Check with `bun run lint` and `bun run build`. Publish the contents of `out/` on a static host that serves directory indexes. No application server or environment variables are required.

- English lives at `/` and Indonesian at `/id/`.
- Edit interface strings in `app/copy.ts` and projects in `app/projects.ts`. English comes first in each pair. Use unique lowercase slugs.
- `app/world/` is the 3D world behind every page, described below. `public/arm.webp` and the project pictures take its place in browsers without WebGL.
- Logo options are in `design/logos.svg`. The active mark is `app/icon.svg`. `public/og.jpg` is the link preview.

## The 3D world

A page is a list of stops, written as `<Stop at="...">` in `app/[[...path]]/page.tsx`. The world reads them and walks the camera from one to the next while the page scrolls. It lives outside React's pages, so it stays when the route changes and flies to the new page.

- `index.ts` is the engine: the route, the camera, light, the beads and the pointer. The attributes a stop can have are listed at the top of the file.
- `places.ts` is the map. Every scene has a name and one address.
- A scene is a class that follows `Station` in `station.ts`: a group of models, how to look at it, `tick` for its motion and `beads` for what the shared beads do there. `arm.ts`, `blocks.ts`, `letters.ts`, `projects.ts`, `lab.ts`, `maths.ts`, `rooms.ts`, `sky.ts`, `system.ts` and `tower.ts` hold the scenes. A new project needs its own map in `PLANS` in `system.ts`, in the order of its `architecture`. `rises` closes the ground behind the menu for a scene that is taller than the screen, and `quick` redraws the shadows on every frame instead of every second one while something thin moves.
- Dots or lines that travel across other small dots or lines flicker. Let them come and go where they stand, as the surface over the book in `projects.ts` does.
- `beads.ts` holds the shared beads. A scene only writes where each bead is, how large and in which tone. Moving them from one scene to the next, the pointer and the light are calculated on the graphics card.
- Before the world opens, `load` in `index.ts` builds every scene of the page, waits for the pictures and for `ready()` of each scene, and draws everything once. Slow work of a new scene belongs in its constructor or in `ready()`, never in `tick`.
- Words on a scene are elements with `data-pin`. `data-pin="top"` stands above the model. A number refers to the scene's `pins`, and the text comes from `labels` in its `note()`.
- `letters.ts` uses [cannon-es](https://github.com/pmndrs/cannon-es) for letters that fall, and `plate.ts` uses [ml-matrix](https://github.com/mljs/matrix) for the eigenvalues of a vibrating plate. Everything is drawn with [three.js](https://threejs.org).
- `glyphs.json` holds the outlines of the Manrope letters that are solid. It has only the letters in use, so new solid words need new outlines.
- `app/labs.ts` lists the courses with the text and slider of each scene. A course can have `topics` instead of a slider: the scene in `maths.ts` goes through its four by itself and reports the current one as `topic` in `note()`.
- `signs.ts` is the menu on a phone. `SiteMenu.tsx` holds ordinary links and hands them to `board()` in `index.ts`, which puts the signpost down where the visitor stands and lays each link over its sign. The words come from the links, so a new menu item only needs its letters in `glyphs.json`. Without WebGL the same links are a sheet made with CSS.

To add a scene, write the class, give it a name in `find()` in `places.ts`, and use that name in a stop.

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
| `scene` | Optional. The place in the 3D world behind the title, one of the names in `app/world/places.ts`. Without it the article gets the scene of the blog. |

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

The article about Anna's Archive has its own as well, in `app/AnnaFigures.tsx`. All take `lang` and a caption.

| Component | Shows |
| --- | --- |
| `AnnaLayers` | What still works when one layer is lost. Interactive. |
| `AnnaSwarm` | Torrents by number of seeders after the shutdown. |
| `AnnaMeta` | How much of each collection Meta had downloaded. |
| `AnnaOdds` | Chance of losing every copy, with separate keepers or one. Interactive. |

To add a figure:

1. Write it as a client component, like the ones in `app/ArmFigures.tsx`, and register it in `app/Article.tsx`.
2. Wrap it in `<figure className="wide">` with a `.fig` box inside. The styles for keys, sliders, switches and readouts are under "Figures drawn for an article" in `app/globals.css`, and the article lies on a sheet that covers the 3D world.
3. Round computed SVG coordinates. Otherwise the server and browser can write different values and React reports a mismatch.

The article list, sitemap and RSS feeds (`/feed.xml`, `/id/feed.xml`) update on build.

## Deploying

adihnursyam.com runs on Cloudflare as static files from `out/`, set up in `wrangler.jsonc`. Merging to `main` only runs lint and build in CI. To update the live site, sign in once with `bunx wrangler@4 login`, then:

```sh
bun run build
bunx wrangler@4 deploy
```

`bunx wrangler@4 rollback` returns to the previous version.
