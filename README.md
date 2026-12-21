# Adi Haditya Nursyam

Static Next.js portfolio. Run `bun install --frozen-lockfile`, then `bun run dev`. Check with `bun run lint` and `bun run build`. Publish the contents of `out/` on a static host that serves directory indexes. No application server or environment variables are required.

- English lives at `/` and Indonesian at `/id/`.
- Edit interface strings in `app/copy.ts` and projects in `app/projects.ts`. English comes first in each pair. Use unique lowercase slugs.
- `app/engine.ts` builds the model. `public/assembly.webp` is its fallback for browsers without WebGL.
- Logo options are in `design/logos.svg`. The active mark is `app/icon.svg`.
