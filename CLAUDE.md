# Working notes for this repo

Next.js 15 App Router, static export (`out/`) served by Cloudflare Workers.
Sibling of `zephryx.in`, `zephryx-academy` and `Zephryx-Security` —
deliberately a separate Worker so a bad push here can't take the other sites
down.

This is the **research** site: writeups, the Sigma detection library, and the
ATT&CK coverage board that ties them together. It was split out of
`zephryx.in`, which keeps the portfolio job — identity (`/whoami/`), the tool
and CVE arsenal (`/arsenal/`), and contact (`/handshake/`). The brand follows
the domain rather than the contents: the site is named for writeups because
`writeups.zephryx.in` is the address people type, even though a third of what
is here is detection rules.

## Why these four things live together

Writeups, detections, the matrix and search are **one unit**, and splitting
them would break real behaviour rather than just being inconvenient:

- `getCoverage()` in `src/lib/attack.ts` reads writeups *and* detections to
  work out which emulated technique has a rule written for it. Move one
  collection away and the board silently under-reports.
- `/search/` indexes both collections, and `CrossContentHint` tells a reader
  filtering writeups that detections match their query too.
- Detections cross-link to the writeup that prompted them ("written in
  response to"), and writeups link back to the rules that came out of them.

The arsenal deliberately did **not** come along: `arsenal.ts` never fed the
coverage calculation or the search index, so it is portfolio proof-of-work,
not research content, and it stays on `zephryx.in`.

## Anything a reader might copy gets a copy control

Inherited from `zephryx.in` as a standing rule, and it matters more here than
anywhere else in the network — a detection page exists so somebody can take
the rule and deploy it. If a value on the page exists so somebody can take it
— a rule, a query, a command, a fingerprint, an identifier — it ships with a
way to take it. Select-and-drag out of a scrolling `<pre>` does not count.

Two pieces implement it; reuse them rather than writing a third:

- **Fenced code blocks** — `codeBlockActions()` in `src/lib/codeblock.ts` is a
  `marked` `code` renderer that wraps each block in a labelled figure with the
  controls. `download: 'always'` offers every block as a file (detections,
  where blocks are rules you deploy); `download: 'named'` offers only blocks
  whose fence names a file (` ```bash recon.sh `), which keeps pasted output
  from being dressed up as something worth saving. Copy is offered either way.
  Bodies render through `<ProseBody parts={…} />`, which binds one delegated
  listener for the page.
- **Single values** — `<CopyValue value={…} label={…} />`, used next to the
  value rather than replacing it.

Controls carry `js-only`, so they are not there without JavaScript and nothing
moves when React loads. Every copy or download announces its result through a
`role="status"` region, and clipboard writes go through `copyText()` in
`src/lib/browser.ts` (which falls back to a hidden textarea outside secure
contexts). All of it is verified against the CSP in `public/_headers` —
`default-src 'self'` permits the blob save, but re-check if that policy tightens.

## This site has no attack surface — keep it that way

There is no form, no `/api/*` route, and therefore no Worker script:
`wrangler.jsonc` has no `main` and no `run_worker_first`, so requests are
served straight from the static export. The sibling sites each carry exactly
one input endpoint and a stack of defences around it; this one carries zero,
which is the cheapest posture to hold. Don't add an endpoint here — if
something needs to collect input, it belongs on the site that already owns
that job.

If a route ever needs a permanent redirect (a renamed slug), add
`main: "worker/index.ts"` plus `run_worker_first: true` and follow the
`REDIRECTS` map pattern in `zephryx.in`'s `worker/index.ts` rather than
inventing a second mechanism.

## The design: your call

The owner picked this on 28 December 2026, after option P (in git history): modern and
premium, with a small hacker touch and a reader who investigates along. Headings and
text are Inter. JetBrains Mono is only for machine text: the domain, code, ids, log
lines and key caps. Lines are 1px and corners 6px.

| File | Holds |
|---|---|
| `src/app/globals.css` | Colour tokens for both themes and the amber and green text |
| `src/app/reader.css` | Bar, icon buttons, keys list, footer, reading page (`rd-`), `.prose` |
| `src/app/home.css` | Home (`hm-`) |
| `src/app/pages.css` | Buttons (`pg-btn`), indexes, board, search, 404 (`pg-`, `wr-`) |

- **Seven things the owner said yes to, so keep them:** the text is never locked behind
  a question; on a phone the list of writeups comes early; the reader can go on where
  they stopped; "In short" at the top; hard words open their meaning; writeups can be
  chosen by topic, with level and time shown; one next writeup at the end. No popups, no
  newsletter box, no scroll animation, and not a question at every step.
- **Every number and drawing is true.** `OpenCase` is drawn from the FortiGate writeup's
  own counts, `RuleLab` reads its limits out of the published rule and stops the build
  when it cannot find them, and `Art.tsx` has one drawing for each writeup, made from its
  finding. A writeup without a drawing stops the build too.
- **Blocks in a writeup** (`src/lib/blocks.ts`): `:::call` asks the reader a question,
  `:::count` and `:::groups` draw numbers as dots. `[SIEM](word:siem)` opens a meaning
  from `src/lib/words.ts`. A heading that ends in `{Short name}` gets that name in the
  contents. The FortiGate writeup uses all of them. Every writeup has an "In short", a few
  words to tap and one call, whose answer must not be in the "In short" above it.
- **They work without JavaScript**: the call is `<details>` and a meaning is a `popover`.
  Controls that do need it are `js-only`.
- **Each writeup is also plain text** at `/<id>.txt` (`src/app/[file]/route.ts` and
  `src/lib/plain.ts`), so a new block needs a text version in `blocksAsText`. The command
  on the page says `https://`, because plain http only answers with a redirect.
- **The saved place** (`src/lib/reading.ts`) is in `localStorage` only and goes away at
  the end of the text. The old place stays until the reader has passed it, and an
  address with a `#` in it wins over it.
- **Writeups and rules open in `Reader`**: its own bar, a progress line with one piece
  for each section, as long as its text, and the contents on the left. On a narrow
  screen the contents are behind a button in the bar.
- **A rule sits beside the section it came from**, through `section` in the rule's
  frontmatter. Under 1240px it moves below that section.
- **Keys.** `useKeys` in `src/lib/prefs.ts` is the one place that listens. It stays
  quiet while someone types, with a modifier held, and under an open picture. Every key
  has a button that does the same thing, a tooltip that names it, and a row in the keys
  list. The list also turns the keys off, which WCAG 2.1.4 asks for, so where the list is
  hidden (phones, tablets) the keys stop too. A new key needs all of that.
- **Links to a section on the same page go through the router** (`toSection` in
  `Reader`, or `next/link`). The router ignores history entries it did not make, so
  after a plain `#` link, Back from the next page changes the address and nothing else.
- **Theme, text colour, text size and keys on or off** live in `localStorage` only.
  `PREFS_SCRIPT` in `layout.tsx` sets them before the first paint, so change it and
  `prefs.ts` together. Without a choice the theme follows the device.
- `PageSignal` is on the index pages, the board and search, small enough that the list
  under it is in view. It really sends the text in its caption, as 8-bit bits on two
  tones, right for 1 and left for 0, so keep the caption and the `text` equal. The 404
  has only noise. It moves for a few seconds and then stops, so it needs no pause button.
- Red is for buttons, small accents and what the reader should look at, not whole
  sections, and the text on a red button is white. Noise is grey and only signal is red.
- Every surface follows the theme. Severity and status colours go on the border,
  with the text on an ink token.
- No `$` prompts, shell commands as headings, window dots, blinking cursors, glow
  or glitch text. Code blocks with real commands are content and stay.
- `ServerAnswer` on the 404 prints the status and headers it really got.

## Other things worth knowing

- Both markdown pipelines disable raw HTML (`html: () => ''`). Content is
  first-party, but that keeps stored XSS off the board entirely — don't
  re-enable it to solve a formatting problem.
- The build is the validator: a malformed ATT&CK id, an unknown technique, or
  a writeup image pointing at a missing file fails `npm run build` rather than
  shipping a quiet gap in the coverage matrix. So does a missing `id`, `question` or
  drawing, an unknown topic or word, and a rule's `section` that the writeup lacks.
- `npm run lint` is not usable — there's no ESLint config, so `next lint`
  drops into an interactive setup prompt. Use `npx tsc --noEmit` plus
  `npm run build`.
- The CSP is `default-src 'self'`, plus `static.cloudflareinsights.com` for scripts: the
  owner allowed Cloudflare Web Analytics on 28 December 2026. Any other external script, font or analytics
  origin needs `public/_headers` widened first, and that should be a
  deliberate decision rather than a fix for a broken embed.
