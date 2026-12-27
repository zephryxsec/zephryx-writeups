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

## The design: a reader with a hacker's keyboard

The owner picked this in December 2026 ("option P"): a quiet reading platform that
feels techy and a little retro, and still looks like a sibling of `zephryx.in`. The
fonts are the parent's, JetBrains Mono for headings and Inter for text. They turned
down pixel and Plex fonts, and a row of key buttons along the bottom.

| File | Holds |
|---|---|
| `src/app/globals.css` | Colour tokens for both themes and the amber and green text |
| `src/app/reader.css` | Bar, icon buttons, keys list, footer, reading page (`rd-`), `.prose` |
| `src/app/pages.css` | Home (`wr-`), indexes, board, search, 404 (`pg-`) |

- **The home page is the shelf.** Each writeup's own `opening` line, the newest one in
  big type beside a few real rows of its `evidence`. Nothing on it is written by hand
  in the page: every line comes from a writeup and every number is counted.
- **Writeups and rules open in `Reader`**: a bar that stays, a rail with a row of blocks
  per section (longer row, longer section), time left, Contents, focus mode and text
  size. Its own bar replaces the site bar, so the text starts high on the screen.
- `--[ 3 - ` before a section title is printed by `src/lib/toc.ts`. A document that
  numbers itself ("Finding 1:", "Step 2:", "Stage 3:") gets no second set of numbers.
  Screen readers skip the mark and the search text leaves it out.
- **A rule sits beside the section it came from**, through `section` in the rule's
  frontmatter. Under 1360px it moves below that section.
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
- Red is for buttons, small accents and one marked phrase, not whole sections, and the
  text on a red button is white. Noise is grey and only signal is red.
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
  shipping a quiet gap in the coverage matrix. So does an `opening` that is missing or
  not in the writeup word for word, and a rule's `section` that the writeup lacks.
- `npm run lint` is not usable — there's no ESLint config, so `next lint`
  drops into an interactive setup prompt. Use `npx tsc --noEmit` plus
  `npm run build`.
- The CSP is `default-src 'self'`. Any external script, font or analytics
  origin needs `public/_headers` widened first, and that should be a
  deliberate decision rather than a fix for a broken embed.
