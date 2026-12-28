# zephryx-writeups

The research half of [Zephryx](https://zephryx.in) — served at
**[writeups.zephryx.in](https://writeups.zephryx.in)**.

- **Writeups** — CTF boxes, bug bounty and real SOC investigations, dead ends included.
- **Detections** — the Sigma rules that came out of them, with tuning notes.
- **ATT&CK board** — which emulated techniques actually have a rule yet.
- **Search** — one box across every collection.

Next.js 15 App Router, statically exported to `out/` and served by Cloudflare
Workers Static Assets. No server, no database, no form — the whole site is
files on a CDN.

## The Zephryx network

| Site | Job |
|---|---|
| [zephryx.in](https://zephryx.in) | Portfolio, tooling & CVEs, contact |
| **writeups.zephryx.in** | Research: writeups, detections, ATT&CK board |
| [academy.zephryx.in](https://academy.zephryx.in) | Training & cheatsheets |
| [security.zephryx.in](https://security.zephryx.in) | Penetration testing services |

Each deploys as its own Worker so a bad push to one can't take the others
down.

## Local development

```bash
npm install
npm run dev          # http://localhost:3000
```

## Checks before pushing

`npm run lint` is not wired up (no ESLint config — `next lint` drops into an
interactive setup prompt). Use:

```bash
npx tsc --noEmit
npm run build
```

The build is the validator: a malformed ATT&CK id, an unknown technique, or a
writeup pointing at a missing image fails the build rather than shipping a
quiet gap.

## Adding content

Markdown under `content/`, rendered at build time.

- `content/writeups/<slug>.md` — images go in
  `public/writeups/<slug>/`.
- `content/detections/<slug>.md` — fenced blocks become deployable rules with
  copy and download controls attached automatically.

Frontmatter drives the home page, the indexes, the ATT&CK board and the search
index; see an existing file in either directory for the shape. Easy to miss:

- `id` (writeups, needed): a short name such as `fortigate`. It is the address of the
  plain text version (`/fortigate.txt`), and `src/components/Art.tsx` needs a drawing
  with the same name.
- `topics` (writeups, needed): one or more of `SOC`, `Active Directory`, `Web`, `CTF`.
- `question` (writeups, needed): what the writeup answers, 100 characters at most. The
  home page and the link to the next writeup show it.
- `short` (writeups, optional): the answer at the top, as three `label: text` lines.
- `corrected` (writeups, optional): the day a mistake in the text was corrected.
- `section` (detections, optional): the heading id in the writeup that the rule came
  from, such as `step-2-kerberoasting`. The rule is then shown beside that section.

A writeup can also ask the reader a question (`:::call`), draw numbers as dots
(`:::count`, `:::groups`), explain a word (`[SIEM](word:siem)`, from `src/lib/words.ts`)
and give a heading a shorter name for the contents (`## Heading {Short name}`).
`fortigate-password-spray-investigation.md` uses all of them.

## Deploy

```bash
npm run deploy       # next build && wrangler deploy
```

See `CLAUDE.md` for the architectural rules that apply when changing this
repo.
