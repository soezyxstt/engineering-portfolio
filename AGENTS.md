<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->

## Writing blog articles

Read "Writing an article" in `README.md` for the commands, front matter and components. `content/blog/two-link-inverse-kinematics/` is the reference for depth and use of visuals. Every article is published under Adi's name, so:

- **Facts.** Every number and claim needs a source: a document Adi supplied, the code, a calculation you checked, or a cited publication. Never invent his experiences, opinions or results. Ask when something is missing.
- **Credit.** Name the people whose work an article builds on, and state Adi's own part exactly. The SCARA robot's hardware came from earlier ITB projects; his part was the control, firmware, HMI and test accessories.
- **Depth.** Take one question from the basic idea to a real result, including results that were bad. Explain each term where it first appears.
- **Visuals.** Give every main section a figure where one helps, and make it interactive when changing a value teaches something. Label simulated data as simulated in the figure and its caption. Every figure needs a caption and alt text or an `aria-label`.
- **Language.** Write plain, natural prose without em dashes. When both languages exist, keep facts, figures and structure the same, but write each one naturally instead of translating word for word.
- **Privacy.** The repository is public. Do not add source documents such as the thesis PDF, or signatures, ID numbers and other personal data.
- **The 3D world.** It stays alive around the content and clear of text. If a scene gets in the way, move the camera or the scene; do not remove or freeze it. Every scene has to explain the text next to it. See `DESIGN.md`.

Before publishing, run `bun run lint` and `bun run build`, then check both languages at desktop and phone widths: every control works, nothing overflows, no console errors. New articles stay drafts until Adi has read them.

Merging does not update the live site. Deploy only when Adi asks; the steps are in `README.md`.
