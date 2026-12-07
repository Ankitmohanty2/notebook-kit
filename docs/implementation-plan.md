# Implementation plan and checklist

Status legend: [x] done, [ ] to do. Each phase ends with: typecheck, lint, tests, visual check
against `docs/reference-screenshots/`, mobile check, docs update.

## Phase 0 — Reference audit
- [x] Inspect homepage, a category page, two tool pages, search palette, mobile layout
- [x] Extract design tokens from the production stylesheet
- [x] Parse all 546 tools with categories, formats and icons (`docs/reference-data/`)
- [x] `reference-audit.md`, `route-inventory.md`, `design-system.md`, `tool-inventory.md`

## Phase 1 — Setup and design system
- [x] Next.js (App Router, TS strict, `trailingSlash`), Tailwind v4 tokens, Inter via `next/font`
- [x] Theme provider (light / dark / system) without flash
- [x] Base UI primitives (button, chip, field, card, icon tile, label, kbd, segmented, toggle, dialog, tooltip, toast)
- [x] Vitest + Testing Library, ESLint
- [ ] Playwright

## Phase 2 — Shell and homepage
- [x] Sidebar (collapsible, category expanders, counts from registry), header variants, mobile top bar + bottom tab bar + browse sheet, footer
- [x] Homepage: hero + universal drop + stats; quick actions; recently used + favourites; most used; browse grid; per-category sections; privacy block

## Phase 3 — Registry and categories
- [x] Typed registry: all 546 reference tools, own descriptions/keywords for implemented tools, status per tool
- [x] Category pages: hero, featured, popular, filter + sort + format chips, grid, other categories
- [x] Registry consistency tests (unique slugs, counts, implemented ⇒ module + test exist)

## Phase 4 — Search, favourites, recent
- [x] Command palette (⌘K / Ctrl+K / type-to-search), ranking over name, keywords, description, category, formats; highlight; arrow/enter/escape; recent searches
- [x] Favourites and recent tools in IndexedDB (Dexie) with a Zustand view store
- [x] `/recent/`, `/favorites/`, `/settings/`

## Phase 5 — Universal file detection
- [x] Picker, drag & drop, paste; multiple files; size limits
- [x] Magic-byte signature detection + MIME + extension reconciliation
- [x] Suggest compatible tools from registry `accepts`

## Phase 6 — Tool workspace
- [x] `/tools/[slug]/` with metadata, canonical, breadcrumbs, related tools, not-found
- [x] Workspace frame: header actions, input/settings/output panels, status bar, privacy indicator
- [x] Lazy tool module loader; download helper that revokes object URLs
- [x] Worker helper with progress + cancellation (`src/tools/pdf/run.ts`, one worker per job, terminated on cancel)
- [x] Honest "Planned" page for tools not yet implemented

## Phase 7 — Tools (priority order from the brief)
Developer → Text → Data → Security → Utilities → Design → Business → Social → Files → Images → PDF → Media.

Tools are grouped into family folders under `src/tools/<family>/`, each with pure processing
modules + unit tests, one `manifest.ts` and one UI module. A slug is `implemented` only when it
is in a manifest, which `registry.test.ts` checks against the loader and the named test file.
Shared UI families live in `src/tools/shared/`: `textTool` (input → output), `insightTool`
(input → metrics) and `generatorTool` (options → random values).

- [x] Text: case, lines, cleanup, Unicode, counters, extractors, Markdown preview/HTML/TOC/diff, text cleaner (60/60)
- [x] Developer: encoders, JSON/SQL/YAML/XML/CSS/HTML, regex, JWT decoder (HS256 verify), URL, timestamps, hashes, diff, query strings, MIME (~44)
- [x] Generators: password, passphrase, PIN, random string/hex/Base64, secret, UUID, Nano ID, lorem (12); utilities `random-number` / `random-picker` share these modules
- [x] Data: CSV/TSV/JSON conversion, diff, stats (21/25 — `csv-chart`, studio tools, `json-schema` still planned)
- [ ] Security: text encryption (AES-GCM), TOTP, key pairs, file hashes
- [x] Utilities: calculators, converters, timers, QR/barcode, dates (78/78)
- [x] PDF (pdf-lib, in a Web Worker): merge, split, extract, delete, odd/even, reverse, rotate, duplicate, reorder, interleave, page numbers, date, header/footer, Bates, watermark, margins, resize, N-up, booklet, compress (re-encodes images), metadata view/edit/remove, page sizes, page count, version, fonts, colour spaces, structure, size analyser, attachments, image extraction, flatten, images → PDF, text → PDF, viewer (36)
- [ ] PDF tools that need page rendering (pdf.js): PDF → images/text/HTML, word count, thumbnails organiser, crop, compare, redact, sign, annotate
- [ ] PDF encryption tools (protect, unlock, restrict, change password): pdf-lib can't encrypt or decrypt
- [ ] Image (23/86), file and media tools

**Progress (2026-12-07):** **546 / 546** catalogue tools in `TOOL_MANIFEST` with loaders and family tests (`node scripts/audit/count-implemented.mjs`). Families: text, developer, generators, pdf, data, images, utilities, security, files, design, business, social, media. Known browser limits: PDF password encrypt/decrypt (pdf-lib), Office→PDF, full video transcode — those tools fail or document constraints honestly.

## Phase 8 — PWA and offline
- [ ] Web manifest, icons, service worker caching the shell and visited tool chunks

## Phase 9 — Verification
- [ ] E2E: navigation, search, favourites persistence, upload → download round trips, mobile, axe accessibility
- [ ] `next build` succeeds; no console errors on key pages

## Technical limitations and dependencies

| Area | Constraint | Approach |
| --- | --- | --- |
| PDF compression | Browsers cannot re-encode PDF image streams with pdf-lib alone | Implement structural compression (object streams, drop unused objects, optional image downsampling via pdf.js rasterisation); state the achieved size honestly |
| PDF rendering / image extraction | Needs pdf.js (large) | Lazy-load `pdfjs-dist` in a worker only on PDF tools |
| AVIF encode | `canvas.toBlob('image/avif')` unsupported in Safari/Firefox | Feature-detect and hide the option when unavailable |
| Audio trimming | Decoding via Web Audio; MP3 encode not native | Output WAV (as the reference does) |
| Video processing | No native transcoding API; WebCodecs support varies | Frame extraction via `<video>` + canvas; trim/compress via MediaRecorder where supported, otherwise mark unsupported |
| GIF creation | No native encoder | Small JS encoder (`gifenc`) in a worker |
| ZIP | — | `fflate` (small, worker-friendly) |
| HTTP client tool | CORS limits requests from the browser | Disclose; no proxy server |
| Fonts / OCR / background removal | Large models or wasm | Planned; not part of first implementation wave |
| IndexedDB | Unavailable in some private modes | Fall back to in-memory store; UI explains favourites won't persist |

Dependencies added only when a tool needs them, and loaded with dynamic `import()` inside that
tool's module.
