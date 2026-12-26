# Alamo Anatomy — Work Journal

Running log of build work: what was done, why, and where it landed.
Chronological — newest entry at the bottom. [README.md](../README.md) says what
the stack ships; this is the history of getting it there.

The convention is in [CLAUDE.md](../CLAUDE.md) under "The work journal". In
short: every working session appends a dated entry, prose over bullets, why
over what, and history is never edited to be right — a later entry corrects an
earlier one and says so.

---

## 2026-09-05 — Journal opened, and 80 commits of history summarised rather than reconstructed (`chore/work-journal`)

The journal starts today, so this first entry is a **backfill**: a deliberately
coarse summary of what came before, written from the commit log rather than
from memory. Detail below this line is trustworthy; detail above it is not, and
nothing here should be cited as though someone wrote it down at the time. The
commit log remains the record for anything before 2026-09-05.

**What this repo is.** The website for the Alamo Anatomy Training Institute
(AATI) — an anatomy training facility whose lab you book, which is what the
`reserve` form is really for: it collects station counts, tissue type, and
whether the booking needs a C-arm, drills or an arthroscope. SvelteKit 2 /
Svelte 5 / Tailwind v4 / Prismic on Netlify, from an **early** fork of the
Reddoor starter — early enough that there is no slice library here at all.
Content is five single-instance custom types (`home`, `about`, `facility`,
`reserve`, `contact`), each with numbered section fields (`s1_eyebrow`,
`s1_heading`), plus an unused repeatable `page`. `src/lib/slices` does not
exist.

**The eras.** 80 commits, all inside one calendar year: 2026-03-24 to
2026-09-01. March (9) and May (10) are the site itself, built by hand in terse
commits — "init homepage", "sticky nav", "initial add of other pages", "mobile
fixes" — with the yarn→pnpm switch on 2026-05-11. Then it stops. **After
2026-05-26 the log contains no design or content work at all**, with one
exception, `250cfef`, which lifted the footer copyright's opacity 60→80 for
contrast. The other 60 are fleet maintenance — a ratio worth stating plainly
rather than discovering later.

June is the largest month (36) and is the onboarding to
`@reddoorla/maintenance`: a run of `chore: sync … config` commits pulling
eslint, prettier, playwright-a11y, lighthouse and svelte configs in from the
fleet, #4 adopting the reusable CI workflow and org Renovate preset as thin
shims, Node 24 + pnpm 11 (#6), the shared Typekit kit `noj4tji` (#7, #8), and
contact + reserve rerouted to the central dashboard ingest (#5). July (11) is
the rest of the fleet's per-site apparatus — Turnstile on the contact form
(#23), the `/health` probe (#25), the smoke suite (#26), and a prerender
origin so canonical, sitemap and robots emit the real host instead of
localhost (#24). August (12) and September (2) are near-pure Renovate, but for
CI on `staging` pushes (#48) and capped Prismic srcset widths with a real
`sizes` on every image (#51), which came down from the starter.

**State as of this entry.** `chore/work-journal`, cut from `main` at
`6541ca5`, tree clean, nothing in flight. Eight branches on the remote outlive
their merged PRs and can be pruned. Note there is **no `pnpm verify`** here —
that gate belongs to the newer starter; CI is the reusable `reddoorla/.github`
workflow at v1.4.1, and locally the checks are still separate (`pnpm lint`,
`pnpm check`, `pnpm test`, `pnpm test:smoke`).

**What changed today.** This repo had no `CLAUDE.md`, so one was created — a
short orientation plus the journal convention — and this file exists.

## 2026-10-04 — Off Slice Machine, onto the Prismic CLI, with no slices to move (reddoor-maintenance#1090, `claude/prismic-cli`)

Phase 4 of the fleet migration (reddoor-maintenance
`docs/prismic-migration-plan-2026-10.md`), following espada#79. Slice Machine
is deprecated by Prismic since 2026-09-18; models are now edited in the Type
Builder, and the generated files come from `pnpm prismic:gen`.

**This was the outlier: a slice library that did not exist.**
`slicemachine.config.json` named `libraries: ["./src/lib/slices"]`, there was
no such directory, and `/slice-simulator` rendered `<SliceZone {slices} />`
with no components. The question was the smallest correct shape, and the CLI
answered it. Run against the missing directory, `prismic gen types` and
`prismic gen slice-index` both exit 0, and slice-index _creates_
`src/lib/slices/index.ts` with an empty `components` map. `libraries: []` is
accepted by the config schema, and so is omitting the key, but neither means
"no library": the CLI's `getSliceLibraries()` treats an empty or absent list
as "use the default", which for SvelteKit is `src/lib/slices/`. All three
configs produced byte-identical types and index files. A
`"libraries": "nope"` config is rejected ("prismic.config.json is invalid"),
so the schema is really being checked. No config stops slice-index writing an
index, so the library stays explicit, the empty index is committed, the
simulator imports `components` from it, and `prismic-codegen` checks both
files like every other site. The alternative, a types-only `prismic:gen` and
gate, would diverge from the fleet in three places and would go stale silently
on the first slice: a temporary slice model made the gate rewrite the index
(`mutation_probe: MutationProbe`), which a types-only gate would not have
compared.

**Types moved to the project root.** Without the `src/app.d.ts` import,
svelte-check went from 0 errors (origin/main, 584 files) to 1
(`[uid]/+page.server.ts`: `uid: string | null` is not `string`, because the
untyped client loses the `page` model). With it, 0 errors. The regenerated
file exports the same 12 type names and the same 90 API ID paths as the
Slice Machine file.

**No framing change.** The site does not opt into the central CSP, has no
`hooks.server`, and `netlify.toml` sets only Cache-Control.
`/slice-simulator` is prerendered. On vite preview (origin/main and the
branch), `/`, `/slice-simulator`, `/contact`, `/health` and `/about` send
neither X-Frame-Options nor a CSP; so does alamo-anatomy.netlify.app for `/`,
`/slice-simulator`, `/about`, `/contact` and `/health` (read 22:05Z). The same
header grep found both headers on prismic.io and google.com, so the absence is
a reading, not a blind spot.

**In sync with Prismic, proven through the connector.** Alamo is `launching`,
so the nightly drift sweep skips it and the 2026-10-04 log has no line for it.
A read-only comparison of the six local custom types against
`get_custom_type` found no differences across 82 top-level fields (tabs, field
keys, type, config). The same script, run first on a copy with a changed
placeholder, an added field and an added slice-zone choice, reported all three.
`list_shared_slices` is empty, and so is the local library.

## 2026-10-04 — The slice simulator leaves every Prismic page's bundle (branch `fix/simulator-chunk-and-encoded-framing`)

Ported from reddoor-starter#168, following caltex-landing#70 and revogen#91; the reasoning and the fixes that failed are recorded in the starter. The question first was whether an empty slice library leaves anything to fix. It does. Six routes and `ScreenWidthMedia` import `PrismicImage`, `PrismicRichText` or `SliceZone` from the `@prismicio/svelte` barrel, and `/slice-simulator` imports `SliceSimulator` from the same barrel. The barrel statically re-exports the simulator, so Rolldown put `@prismicio/simulator` into a chunk shared with the public pages, and every route under `[[preview=preview]]` preloaded it. `scripts/prismic-barrel.ts` declares that one re-export-only module side-effect-free, and Rolldown then binds each import to its own module.

Measured from the build manifest as each node's static-import closure, gzipped, before → after: home 39,299 → 34,588, `[uid]` 32,290 → 24,066, `about` 37,390 → 32,680, `contact` 50,196 → 45,432, `facility` 38,481 → 33,771 and `reserve` 65,861 → 61,098. Before, all six reached the simulator chunk. After, only `/slice-simulator` does (32,343 → 28,671), and it carries the code in its own node. The root layout (43,583 → 43,586) and `/thank-you` never reached it.

There is no framing change. The site has no `hooks.server` and sets no X-Frame-Options or CSP anywhere, and `vite preview` showed neither header on any path before or after, including `/slice%2Dsimulator`.

The proof is `tests/smoke/slice-simulator.spec.ts`, which reads the build manifest from disk. It sits in Playwright rather than vitest because this repo's vitest only collects `src/**`. On `main` it failed the bundle check (1 of 3). On this branch it passes 3 of 3. With the plugin removed from `vite.config.js` and the site rebuilt, the bundle check fails again. The plugin is imported without an extension because `svelte-check` runs `checkJs` here.

## 2026-10-12 — SvelteKit 3 on staging, and the staging flow (#69, #70)

Part of the fleet roll-out in reddoor-maintenance (backlog item P1-45, Operator decisions 113, issue #545). Alamo now has a `staging` branch, a Netlify branch deploy at `https://staging--alamo-anatomy.netlify.app` (the site's `allowed_branches` went from `main` to `main, staging`; nothing else in `build_settings` changed), and a `main-gate` workflow that lets only `staging` or a Renovate patch or minor into `main`. Kit 3 went onto `staging` first. The operator promotes it to `main`, after creating the `staging` ruleset: this repo deletes head branches on merge, and a promotion PR's head is `staging`.

**Kit 3 replaces Renovate's #67 and #68 together**, because adapter-netlify 7 peers kit `^3`. The config moved from `svelte.config.js`, which kit 3 refuses, to `sveltekit.config.js` on `createKitConfig` from `@reddoorla/maintenance` 0.107.0, and svelte went to `^5.57.1`, which kit 3 needs. Env reads moved to `$app/env/*` against `src/env.ts`; kit 3 makes an undeclared read silently `undefined`, so a missing `FORMS_INGEST_TOKEN` there would have been a reserve form that stopped delivering with nothing failing. The `preview` matcher moved to `src/params.ts` and returns its segment, because under kit 3 a `false` return counts as a match.

**The origin was alamo's real exposure.** Kit 2 took Netlify's `URL` as `prerender.origin`. Kit 3 removed that for `paths.origin`, which is also the only origin its CSRF check accepts a form POST from, so setting it would have made `/contact` and `/reserve` answer 403 on any other host. Left unset, prerendered pages see `http://sveltekit-prerender`. Seven places wrote that into the build: canonical, og:url, og:image, twitter:image, the JSON-LD `url`, the robots.txt Sitemap line and every sitemap `<loc>`. They now go through `siteOrigin` and `siteHref` in `$lib/site-origin`, which get the build's `URL` through a Vite `define`, the starter's and vida's pattern. Built with `URL` set, no HTML, robots.txt or sitemap file names the placeholder; built without it, 7 do, which is the control that shows the grep can see it. Canonical and og:url read `page.url.href` rather than `.origin`, so `siteHref` exists to swap only the origin and keep the path.

**`vitest` now collects `scripts/`.** The kit-config gate (vida's, minus its CSP and prerender-policy cases) lives there. The slice-simulator smoke spec read kit 2's client path; kit 3 writes `.svelte-kit/generated/build/client-optimized/app.js`, the same fix gallerysonder#116 needed after its first CI run.

**Review round 1 found no blocker or major.** It ran the built Netlify function with real requests: a same-origin form POST from an alias host gets a 303 to `/thank-you` and reaches the ingest, and a cross-origin one gets 403, as on kit 2. Its one finding I fixed: putting `page.url.href` or `page.url.origin` back in the layout left all 24 tests green. Source guards in `prerender-origin.test.ts` now turn both red. My first guard broke its whole test file under jsdom, where `import.meta.url` is not a `file:` URL, and the mutations "passed" at 22 tests. The drop from 24 is what gave it away, and the harness now prints failed suites. Still covered only by the build: the `define` reaching `$lib/site-origin`.

**Not fixed, fleet-wide:** `@prismicio/svelte` 2.2.2, the latest, still peers kit `^2`. Its `PrismicPreview` calls `goto(..., { noScroll: true })`, which kit 3 throws on under dev only, so ending a Prismic preview throws on `pnpm dev` and scrolls to the top in production. Read from kit's source, not reproduced in a browser.

**Staging matched production.** `/health` is identical (`ingestUrl`, `ingestToken` and `turnstile` all true). The 3 page tests in the smoke suite pass against both. The 2 built-client tests read a local build, so they skip against a remote host.

## 2026-11-04 — main brought into staging, package.json fork resolved to the newer side (this PR)

`main` (`edc6978`) and `staging` (`75d8936`) conflicted in `package.json` as well as `pnpm-lock.yaml`. `main`'s non-major group (#96) had raised `@reddoorla/maintenance` to `^0.109.0` next to `@prismicio/svelte ^2.2.1`; `staging` carried the `@prismicio/svelte ^3.0.0` major next to `^0.107.0`. Maintenance's `staging-bring-main.mjs` stops on any conflict outside the lockfile, so this one was the operator's, and his answer was to take the newer side of each: `@prismicio/svelte ^3.0.0` and `@reddoorla/maintenance ^0.109.0`.

The lockfile is the part worth recording. Here pnpm 12.5.1 could not merge its own conflict markers ("Ignoring broken lockfile … simple key expected ':'"), unlike on the four other staging-flow sites the same evening, and re-resolved the whole tree. That fresh resolve carried 23 package versions neither branch had ever run (Tailwind 4.3.4, `@prismicio/svelte` 3.2.0, `eslint-plugin-svelte` 3.24.0). Seeding pnpm with `staging`'s lockfile instead changed exactly one of `staging`'s versions (`@reddoorla/maintenance` 0.107.0 → 0.109.x), and, compared package by package, downgraded nothing `main` runs and dropped no package `main` has. Seeded from `main`'s lockfile it would have thrown away 67 of `staging`'s newer lock-file-maintenance versions. So the lockfile here is pnpm's `--lockfile-only` run over `staging`'s lockfile. `pnpm install --frozen-lockfile`, `pnpm lint`, `pnpm check` and `pnpm test` (35 of 35) are green on it.

## 2026-11-09 — `@types/node` back to Node 24's major, `^24.19.2` (reddoor-workspace P1-106)

`package.json` declared `"@types/node": "^25.7.0"` while `.nvmrc` runs Node 24.22.2, so svelte-check checked this site against Node 25's API, which Netlify never runs. The range arrived with the 2026-05-11 "mobile fixes" commit (`a5f97e6`), with nothing saying why, so it reads as incidental rather than a deliberate pin. The fleet census for P1-106 (lock-file maintenance dropping undeclared `@types/node` on roalson-interests, its #344 and #346) found every other declaring site on the Node 24 major. This puts Alamo there too with `pnpm add -D @types/node@^24.19.2`: the lockfile moves 25.9.9 → 24.19.2, and the peer resolutions under vite and vitest follow. Alamo was never at risk of the Roalson failure itself, because it already declared the package.

## 2026-11-10 — main brought into staging again, lockfile kept as staging's (this PR, into `staging`)

The promotion #107 (opened 3:38pm PT 11-09, carrying P1-106's `@types/node ^24.19.2` from #106) went dirty overnight, and the operator saw it at about 9:15am PT on 11-10. Nothing new arrived after it opened. On 11-09, between 1:41pm and 1:58pm PT, Renovate's non-major group #104 merged to `main`, while lock-file maintenance #105 and P1-106 #106 merged to `staging`. All three rewrote `pnpm-lock.yaml`, and git merges a lockfile as text. `git merge-tree` names `pnpm-lock.yaml` as the only conflicting file, and `main` touched no `package.json` at all. This is the weekly lockfile race the staging-flow runbook describes, not a fork.

The branch is maintenance's `scripts/staging-bring-main.mjs` (`main` `490f148` into `staging` `fbe8c7e`), with one change after it ran. pnpm 12.5.1 merged its own conflict, and compared package by package against both sides, it downgraded nothing `main` runs. But it put three of #105's versions back to `main`'s older ones: adapter-netlify's own `rolldown` 1.3.0 → 1.2.16 (with its bindings, `@emnapi/*` 2.0.0-beta.2 and `@oxc-project/types` 0.157.0), kit's `cookie` 2.0.2 → 2.0.1, and `@netlify/types` 3.3.1 → 3.3.0. Because `main` changed no `package.json`, the same comparison showed that `staging`'s lockfile is already at or above `main`'s for every package. The two exceptions are `@types/node`, which P1-106 moved from 25.9.9 to 24.19.2 on purpose, and `cssesc`, which `postcss-selector-parser` 7.2.0 no longer depends on. So the merge commit's lockfile is `staging`'s, passed through `pnpm install --lockfile-only`, which left it unchanged, and the merge's tree is `staging`'s exactly. It lands as a merge commit, so `main` is a parent and #107 has nothing left to merge. This is the same choice as 11-04's entry (seed from `staging`), reached this time by measurement instead of by a pnpm failure. `pnpm install --frozen-lockfile`, `pnpm lint`, `pnpm check` (0 errors, 0 warnings) and `pnpm test` (35 of 35) are green on it.

Belief corrected: "pnpm merged the lockfile" is not "nothing was lost". The script's own checks (no markers, no stray files) passed on a lockfile that had quietly dropped part of the other side.

## 2026-12-07 — prettier-plugin-svelte ^4.2.0, and the reformat it asks for (this PR, into `staging`)

Renovate's non-major PR #111 went red at `prettier --check`, its first CI step, because its lockfile moved `prettier-plugin-svelte` 4.1.1 → 4.2.0 inside the old `^4.0` range. 4.2.0 stops hugging closing tags and puts an element's text on its own lines. This PR takes the plugin to `^4.2.0` here (only the plugin's own lockfile lines change) and reformats exactly the 2 files 4.2.0 flags, the same list CI named: `src/lib/components/Footer.svelte`, `src/routes/[[preview=preview]]/reserve/+page.svelte`.

The reformat changes no output. Every reformatted file compiles byte-identical, client and server, under svelte 5.57.3 (this branch) and 5.60.2 (Renovate's); the comparer passed its control first, where a planted ` x` gives a difference. Restoring `src/lib/components/Footer.svelte` fails `--check` on that file alone, and the reformatted files also pass under Renovate's prettier 3.10.2. Renovate's #111 (`main`) and its lock-file maintenance PR on `staging` go green once this is on `staging` and then on `main` through the operator's promotion; Renovate's branch itself is not touched.

The same cause was fixed on about twenty fleet repos in November (reddoorla/reddoor-maintenance#2150 and reddoorla/reddoor-maintenance#2237); this repo was not in those sweeps. A lockfile census of every repo with an open Renovate PR on 12-07 found eight still on 4.1.1, and each got this same PR.

## 2026-12-24 — the pre-launch fixes: menu, forms, headings, titles, search blocking (#125 to #133, into `staging`)

The December review (reddoorla/reddoor-workspace `audits/2026-12-22-reddoor-wide-review/F06`) listed what a visitor would trip over on launch day. One PR per concern, and this one, the forms, carries the entry for all of them. The background video is separate (#135) because its files need a storage upload first.

**Search blocking reads each request's host, not the build's URL.** Pages here are prerendered once and served on every host, so a `<meta name="robots">` decided at build time would have followed them onto the real domain until the next build. The edge function in `netlify/edge-functions/noindex.ts` adds `X-Robots-Tag: noindex` on `*.netlify.app` and on `/preview/*`, and nothing anywhere else. Launch has nothing to switch off. `robots.txt` stays open, because a crawler that may not fetch a page never sees its `noindex`. Two things learned: Netlify puts the same header on every deploy preview by itself, so a preview proves nothing and the staging host is the check; and a response the function rewrites stops answering 304, which costs only `netlify.app` hosts.

**The menu fix nearly made things worse.** The open menu now puts the page behind it out of reach (`inert`). The first version cleared that only when the menu closed, and the header's Contact Us button and the browser's Back button both leave the menu open. A keyboard visitor would have arrived on a page that did not exist for them. All my tests passed; a reviewer found it by pressing Back. The menu now closes on every arrival.

**The landscape dialog's Close button opened up a screen nobody had seen.** Until now a phone held sideways never got past that dialog. Once it did, the menu's Home link sat under the header at 844x390. The links now sit closer together under 480 px of height, and scroll under about 300.

**The labels wrap their controls** rather than using `for` and `id`. flatpickr replaces a date field with an input of its own, and a different one on phones. A wrapping label names whichever of them is visible, so the old code that copied labels across is gone. I also believed flatpickr dropped `required` on phones, and wrote a fix and a comment saying so. It does not; only its `tabindex="1"` was wrong.

**Headings moved level without moving a pixel.** `.h1` and `.h3` classes carry the old sizes. Outside the video band, home, about and facility are the same as production at 1280, 900 and 390, compared pixel by pixel.

Left alone, all older than this work: the desktop date fields are marked required but not enforced, because flatpickr makes them read-only and browsers skip read-only fields; a failed submit without JavaScript empties the form; the small line above each title is an `<h4>` before the `<h1>`; the footer links are 12 px tall to a thumb; there is no Content-Security-Policy.

## 2026-12-24 — our own short loops instead of the Vimeo background (#135, into `staging`)

The home, about and facility pages streamed their background from Vimeo. Measured on production over ten seconds without scrolling, a phone took 20,860 kB on `/` and 39,149 kB on `/facility`, about four times what a 1280 px desktop took (5,381 and 11,645 kB). Each page now plays one silent loop of 6 to 8 seconds, cut from the stock clips Reddoor bought and served from R2. There is a 1080 WebM, a 1080 MP4 for browsers without WebM, and a 720 MP4 for phones.

**Prismic still holds the Vimeo number.** `src/lib/background-loops.ts` maps today's three numbers to loops, so no content or model had to change. The cost is that a new number in Prismic plays from Vimeo again, without the pause button, until a loop is cut and added to the map.

**The loop is absent, not hidden, for a visitor who asks for less motion.** There is no `<video>` and no request, only the still picture. Everyone else gets a 44 px pause button, and a video they paused stays paused when they scroll away and back.

**The nine files went up through a one-shot workflow** on the branch `claude/r2-loops-upload`, which is never merged, because the R2 keys exist only as organization secrets. It refuses to overwrite a file whose bytes differ, and it reads each file back. The names carry a date and the files are cached as immutable, so a new cut needs a new folder.

**A deploy preview cannot be weighed as it stands.** The preview read 2,539 kB on a phone, which looked wrong for a 686 kB loop. Netlify's preview toolbar loads three promotional videos of its own, 1.3 MB in all, plus its scripts. Measure on the staging host.

## 2026-12-24 — the landscape dialog's double tap, focus and Escape (#137, into `staging`)

29 Navy's review of the same dialog (reddoorla/29-navy#161) found faults that #129's version might share. Measured on staging, and on production once #136 had taken it there, at 844×390 and 932×430 with reduced motion on and off, it had these:

- **A second tap on Close went through to the page**, on all five pages. Svelte makes the dialog `inert` while it fades, so a tap 90 ms after the first landed on whatever was underneath; scrolled on `/contact`, that is a form field. A layer around the dialog now takes it, for 400 ms.
- **Focus was dropped on `<body>`** when nothing had it before, and when the phone was turned back mid-fade. Tab now goes on from `#main-content`, and a turn back puts the focus on Close.
- **One Escape closed the dialog and the menu behind it.** Both listened on the window, and the menu's came first. The dialog now hears the key on its way down and stops it there.
- **Closing scrolled the page** to the field that got the focus back, 0 to 305 px on `/contact`. It stays put now.

A double tap opening the menu was the one thing not found: Close is in the middle of the screen, away from the menu button.

**Belief corrected: the fade does not always last 400 ms.** The first version had no timer of its own, because this site fades with reduced motion on too. But Svelte plays a closing fade back from wherever the opening one had got to, so closing 100 ms in gave a layer that lasted 115 ms, and a second tap still got through. Two reviewers measured it. An empty span inside the layer now holds it for 400 ms.

**The fallback never leaves `<main>` focusable.** It took three versions. The first gave `<main>` a lasting `tabindex="-1"`, as ERP's and 29 Navy's layouts have. Here that was new, and it reached desktop visitors who never see the dialog: a click on any text focused `<main>`, and the next Tab jumped back up the page. The second took the attribute away when `<main>` lost the focus, which left the same jump for a visitor who closed the dialog and then tapped some text. The third copies what SvelteKit does after a page change: add the attribute, focus without a ring, remove it in the same breath. `<body>` is then the focused element (at once in Chromium, a frame later in Firefox), but the next Tab goes to the first control in `<main>`, and after a tap on text it goes on from that text.

Tab in the dialog now always goes to Close. A tap on the black background used to take the focus off it, with no way back by Tab.

Usage: see ledger, session_013FT5PCuHdHerD1DV4koJiY.

## 2026-12-26 — `main` brings itself into `staging` (this PR, into `staging`)

Renovate merges patches and minors straight into `main`, and `main` takes only an up-to-date branch. So each of those merges put an open promotion PR out of date until somebody ran the bring-main script by hand: #121 did it to #140 this morning, and #141 was the hand fix. This site is the first to have a job for it. On every push to `main` it merges `main` into `staging` through a PR of its own, once CI passes. When it cannot, it opens one issue here, "Staging sync: main is not reaching staging".

The work is in reddoorla/reddoor-maintenance#2461 and is called at `@main`, so a fix there needs no PR here. Renovate would pin that to a commit, so `renovate.json` tells it to leave that one line alone. What the job does and when a person has to act: "The sync job" in that repo's `docs/runbooks/staging-flow.md`.

**It cannot start until it is on `main`.** The promotion that carries it is itself a push to `main`, so that merge is its first run. Merging #140 had left `staging` one commit behind again (the merge commit); this branch was cut from `main`, so landing it as a merge commit makes up that one too.

Nothing a visitor sees changes.

Usage: see ledger, session_013FT5PBuL5TUobKaH98ZGNH.

## 2026-12-26 — Previews keep the thank-you page, and the landscape dialog keeps the focus (`claude/issue-cleanup-16`, into `staging`)

Six issues, #80, #84, #85, #86, #87 and #138. Two change what somebody meets.

**An editor who sent a form in a preview got "Page not found" (#87).** The issue called it unverified; it is real, and `/preview/contact` showed it on the first try. `PrismicPreview` puts `/preview` in front of every move inside a preview, the form's redirect to `/thank-you` included, and that page sat outside `[[preview=preview]]`. It has moved in with the others. Exempting it would have worked for the redirect, but its "Back to Home" would then have left the preview. Ordinary visitors still get `/thank-you`.

**A page change behind the landscape dialog dropped the focus to `<body>` (#138).** SvelteKit moves the focus there on every page change. The dialog now takes it back afterwards, if it is still open, and on closing sends it to the new page's main content. Without that second half, which review found, a visitor who tapped a footer link and turned the phone mid-load was sent back to that link.

The rest is about the preview prefix. The rule was written twice, in the layout and in `PrismicPreview`, and is now `src/lib/preview-path.ts`. The scroll hook strips the prefix from both ends, so a click on the previewed page's own link scrolls smoothly again. `PrismicPreview` lost two props nothing passed.

Tests: the end-of-preview bypass is run for the first time, and first load and back/forward are covered. The `/about` to `/about#team` case is gone, because kit never sends a same-page hash link to that hook; a changed query is the real one and replaced it. A belief corrected: the test named "does not treat a path that only starts with the word preview as a preview" passes with the rule broken, since it compares two paths that never match. The rule now has its own test.

`@prismicio/svelte` 3.3.0 ships a component that would replace the local `PrismicPreview`, as espada did today. It also moves the toolbar to v5, so it is not folded in here.
