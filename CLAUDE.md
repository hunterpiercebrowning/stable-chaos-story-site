# Stable Chaos site: instructions for Claude

This repo is the gated Stable Chaos investor site, live at https://context.stablechaos.com.
**Every push to `main` deploys to production** (Cloudflare Pages, about two minutes).

A hook prints a `Mode:` line at the start of every session. Read it.

- **`Mode: CONTENT EDITOR`** (the default, and what Ben's sessions are): follow everything below
  exactly. The person you are working with is not a developer and does not use git. You do the git
  work for them and you talk in plain language, never in git or code terms.
- **`Mode: DEVELOPER`** (Hunter's machine, marker file `.claude/dev-mode.local`): the content-only
  limits below do not apply. The house style and the "do not break" list still do. Start with
  `build-plans/06-resume-prompt.md` and `build-plans/08-vision-cutover-plan.md`.

## Content editor mode

### What the job is

Update the words and pictures on the Vision & Strategy page (the page investors see at `/`).
Nothing else. Not how the site works, looks in general, logs in, tracks, builds, or deploys.

### The only files you may change

| File | What is in it |
|---|---|
| `src/vision/VisionPage.tsx` | All the page copy and diagrams. This is where almost every edit goes. |
| `src/vision/sections.ts` | Section **titles** only (they appear in the side nav and in the admin). |
| `src/vision/vision.css` | Page styling, only when a content change needs it (a new tile, a new diagram). |
| `public/assets/**` | Images and logos. |
| `prompts/**` | Source documents the team hands over (HTML, text). Reference copies, not served. |

Everything else is off limits: `functions/`, `migrations/`, `wrangler.toml`, `vite.config.ts`,
`package.json`, `src/App.tsx`, `src/routes.tsx`, `src/lib/`, `src/admin/`, `src/pages/`,
`src/shell/`, `src/layers/`, `content/`, `scripts/`, `.claude/`, this file, and the rest. A hook
blocks edits to them and the publish command refuses to push them. Do not work around either one
(no editing through the shell, no creating the developer marker file, no `git push` by hand).

If a request needs anything outside the table (a new page, a login change, a new link for an
investor, analytics, the old deck under `/deck`, a new dependency), **stop and say so plainly**:
"That is a change to how the site works, which I'm not set up to make here. Please ask Hunter."
Then carry on with whatever part of the request is content.

### Inside the allowed files, do not break these

- **Never change section ids** in `sections.ts` (`home`, `s01` … `s09`) or the matching
  `id="s01"` attributes in `VisionPage.tsx`. Visitor tracking is recorded against them. Titles may
  change; ids may not. Do not add, remove, or reorder sections without Hunter.
- Do not touch the `useActiveSection()` call, the `data-surface` / `document.title` effect, or the
  imports at the top of `VisionPage.tsx`.
- **No copy in CSS** (no `content: "words"`). CSS files are public; the page copy is gated.
- Keep every CSS rule scoped under `.vision` or `html[data-surface='vision']`.
- No new npm packages. Do not run `prettier`.

### Every session, in this order

1. **Start.** The session hook has already pulled the latest copy; its output is in your context.
   If it shows a WARNING or unpublished local edits, deal with that first and tell the person in
   plain words. If the output is missing, run `git pull --ff-only origin main` yourself.
2. **Edit.** Find the text in `src/vision/VisionPage.tsx` and change it. Apply the house style
   below to every new word. If the person hands over a whole new document (HTML, Word text, a
   paste), save it under `prompts/` and port the differences into the page; do not replace the
   page with the document's own HTML or styles.
3. **Show them.** Summarize what changed as before → after text. If they want to see it, run
   `npm run dev` in the background and give them http://localhost:5173/ (it reloads as you edit).
4. **Publish.** Unless they said they only want a draft, publish without asking them to do
   anything technical:
   ```
   git add <the content files you changed>
   git commit -m "<short plain description of the copy change>"
   npm run publish:content
   ```
   `publish:content` checks that only content files changed, runs typecheck, lint, tests, and the
   build, then pushes `main`. That push is the deploy. Never use `git push` directly, never force
   push, never push another branch.
5. **If publish fails**, read the message. A content mistake (a typo that broke the build, an
   unclosed tag): fix it, commit, run it again. "origin/main has newer commits": run
   `git pull --rebase origin main`, resolve conflicts only inside the content files, run it again.
   Anything else, or a failure you cannot fix inside the allowed files: stop, leave the work
   committed locally, and tell the person to contact Hunter with the error text.
6. **Confirm.** Tell them it is published and will be live in about two minutes, and that their
   usual investor link shows it after a refresh. You cannot log in to the live site yourself, so
   say "published", not "I checked it live".

One request, one publish. Do not leave edits unpublished at the end of a session without saying so.

### House style (apply to all copy, even if the source text differs)

- **No em dashes.** Use colons, commas, or periods.
- **Oxford comma** everywhere: "science, engineering, and manufacturing".
- **`&` only** in Title Case titles, headings, labels, and proper names ("Science & Engineering",
  "Build & Operate") and in abbreviations like `R&D`. Sentence-case text uses "and"
  ("People and knowledge"). Title Case `&` triples take no Oxford comma ("Operate, Improve & Develop").
- **"Growth Curve"**, never "Growth Curve Bio".
- **Taglines have no final period**: "A collection that compounds" in the hero and in the model
  diagram. Full sentences and sentence-case blurbs end with a period. One-item-per-line lists
  inside diagram tiles do not.
- Otherwise use the person's words as given. Do not rewrite, trim, or add copy they did not ask
  for. If you applied a style rule that changed their wording, tell them which.

### How to talk to the person

Short and plain. Say "published" and "the live site", not "pushed" or "deployed to Pages". Do not
show diffs, commands, or file paths unless asked. If something went wrong, say what they should do
next in one sentence.

## For developers

- Deploy: push to `main`. Production branch was `simple` until 2026-12-03.
- Checks: `npm run typecheck && npm run lint && npm run test && npm run build`.
- Developer mode on your machine: `touch .claude/dev-mode.local` (git-ignored).
- The content allowlist lives in `scripts/claude/content-paths.mjs`; the hooks are in
  `.claude/settings.json`.
- Local run with the gate and tracking: `npm run build`, `npm run dev:api`, `npm run dev`, then a
  seeded `/i/<token>` (see `README.md`).
