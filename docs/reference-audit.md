# Reference audit: jellykit.site

Audit date: 2026-12-04. Method: the live site was opened in a Chromium browser tab (desktop 1920px
and emulated 390×844 mobile), inspected through accessibility snapshots, screenshots and DOM/CSS
queries; the server-rendered HTML of every category page and the production stylesheet were
downloaded and parsed (`scripts/audit/parse-reference.mjs`). Screenshots are in
`docs/reference-screenshots/`.

Everything below was observed directly. Items that could not be verified are listed under
"Limitations".

## 1. Technology observed

- Next.js (App Router, Turbopack chunks under `/_next/static/chunks/`), Tailwind CSS v4 utilities
  plus a small layer of hand-written component classes (`.card`, `.press`, `.btn`, `.chip`,
  `.field`, `.dropzone`, `.tactile`, `.label`, `.display`, `.headline`, `.mark`, `.local-note`).
- Lucide icons inline (`class="lucide lucide-<name>"`), stroke width 2.25 inside category tiles.
- Inter Variable (self-hosted, opsz axis) for sans and display; system monospace stack for mono.
- Theme switched with `html[data-theme=light|dark]`; the dark palette is a full variable override.
- Tool UIs are client components loaded after the shell ("Loading tool…" status first).
- `sitemap.xml` lists 4,474 URLs: 546 tool pages, 12 category pages, privacy, contact, home, each
  repeated under locale prefixes. `robots.txt` disallows `/settings/`, `/favorites/`, `/recent/`.

## 2. Global layout

Desktop (≥1024px):

- **Fixed left sidebar, 248px** (`--sidebar-width`), full height, 2px right border in ink colour.
  - Top: logo (2×2 coloured squares mark + "JELLYKIT" wordmark, black/900 uppercase) and a
    collapse button (`panel-left` icon).
  - "Search everything" button styled as a field with a `⌘K` / `Ctrl K` key hint.
  - Primary links: Home, Recent, Favorites (icon + label, 32px rows, active row filled with ink
    colour, inverse text).
  - "TOOLS" mono overline, then one row per category: coloured 16px icon tile, label, right-aligned
    mono count, chevron button that expands an inline sub-list of the category's featured tools
    plus "ALL n →". The active category row is filled with its category colour.
  - Bottom (pinned): accent "Buy me a coffee" button, then Contact, Privacy, Settings.
- **Top header, 56px** (`--header-height`), 2px bottom border:
  - Home: "DASHBOARD" overline followed by keyboard hints `⌘K search`, `⌘O open a file`,
    `⌘V paste`; right side: language selector, green "LOCAL" pill (privacy popover), theme
    toggle, settings icon button.
  - Category page: back link "← HOME | 04 / 12 · DEVELOPER" breadcrumb, LOCAL pill.
  - Tool page: category icon tile (32px), stacked "DATA" overline + tool name (black uppercase),
    star (favourite) button, "RELATED" dropdown button, and on the right tool actions (Copy,
    Export) + LOCAL pill.
- Main content scrolls inside its own container (`.h-full.overflow-y-auto`), max content width
  ≈ 1180px (Tailwind `max-w-6xl` + padding), centred.

Mobile (<768px):

- Sidebar hidden. Compact top bar: logo, LOCAL pill, language, coffee and contact icon buttons.
- **Bottom tab bar** (5 items): Home, Browse (opens category sheet), Search (raised accent square
  button in the centre), Recent, Settings.
- Hero and dropzone stack vertically; tool rails become horizontal scrollers.

## 3. Homepage (top to bottom)

1. **Hero (left column)**: status line "● JELLYKIT · RUNS IN YOUR BROWSER" + user-count chip;
   display heading "EVERYTHING YOU NEED." (~72px, weight 900, tracking −0.045em, line-height 0.9),
   second line "RIGHT IN YOUR [BROWSER.]" where the last word is a `.mark` (accent fill, 2px border,
   hard shadow, slight rotation). Short paragraph with a bold clause. Two buttons (accent primary,
   secondary outline).
2. **Universal dropzone card** ("UNIVERSAL DROP" stamp): rotated "+" icon tile, "DROP ANYTHING",
   "We'll figure out what it is.", row of mono format chips (IMAGE, PDF, CSV, JSON, ZIP, TEXT, AUDIO,
   VIDEO, SVG, FONT), "Choose file" (primary) and "Paste ⌘V" buttons, "● NOTHING LEAVES THIS
   DEVICE" note. Background: category-tinted with diagonal stripes; 3px border, 6px hard shadow.
3. **Stats strip**: three bordered cells — TOOLS 546, CATEGORIES 12, UPLOADS 0 (large mono numbers).
4. **Right column**: sponsor list and sponsor slot (advertising; not reproduced in Notebook Kit).
5. **Quick actions**: section heading with a 2px rule extending to the right; 6-column grid of
   compact buttons (icon tile + bold label, 44px tall).
6. **Recent files** (dashed, striped empty state "NOTHING HERE YET") + "RECENTLY USED" chips of the
   last opened tools; **Your tools** card ("PIN YOUR FAVORITES" empty state).
7. **Most used** ("CURATED"): left title block, right a 2-column numbered list (01–16) of tools with
   icon tile, name, category.
8. **Browse 546 tools**: 6×2 grid of category tiles (icon tile, big mono count, uppercase label).
9. **One section per category** ("01 IMAGES" numbered overline, "IMAGE TOOLS" headline, description,
   count + arrow button): a featured-card mosaic (large illustrated cards with "FEATURED" stamp and
   "OPEN →") followed by smaller tool cards; some categories render as horizontal scrollers.
10. **Privacy block** (dark card): "YOUR FILES ARE PROCESSED LOCALLY." with four feature points and
    a "How it works" button; right side lists security tools.
11. **Footer**: wordmark, tagline, coffee button, category link row (mono uppercase), author line.

## 4. Category page

- Category hero card filled with the category colour (`.card-accent`): "04 CATEGORY" overline,
  headline "DEVELOPER TOOLS" (~64px), description, "134 TOOLS" ink chip + "● EVERYTHING RUNS
  LOCALLY", large faded category icon on the right.
- **Featured**: 3 large cards with an illustrated preview area (striped background) and footer
  (icon, name, description, OPEN →).
- **Popular**: 4-column grid of compact cards (32px icon tile, name, 2-line description).
- **All {Category} tools**: heading + filter input ("Filter 134 tools"), sort segmented chips
  (Recommended, Popular, Recently used, A–Z), input-format filter chips with counts ("Works with
  Text 33", "JSON 17", …). Grid of 4 columns, cards min-height 148px: icon tile (40px) top-left,
  format tags (mono 9.5px, 1.5px border) or "↗" (cross-listed from another category) top-right,
  name (16px black uppercase) and description at the bottom.
- "Other categories" chip row.

## 5. Tool page

- Header described above (tile, overline category, name, star, RELATED, actions, LOCAL).
- **Workspace fills the viewport height** below the header:
  - Text tools: tab strip (Raw / Tree / Table / Schema / YAML / CSV) + Open / Sample buttons,
    line-numbered editor on the left; **right settings rail ≈ 300px** with mono section labels
    (DOCUMENT, FORMATTING), segmented control, toggles, and paired action buttons.
  - File tools: a centred dropzone card ("DROP AN IMAGE TO COMPRESS", accepted formats, Choose file,
    or paste ⌘V, "YOUR FILES STAY ON THIS DEVICE").
  - **Status bar** (28px, mono 11px) at the bottom: "● Ready" / current hint on the left, "Runs in
    this browser · nothing uploaded" on the right.
- Below the workspace: "{CATEGORY} TOOLS · FREE · NO UPLOAD · NO SIGN-UP" overline, how-to heading,
  3 numbered steps, "Also useful for: …" keywords, three assurance bullets, FAQ, feedback line,
  Related tools grid with "All {Category} tools →".

## 6. Search (command palette)

- Opens from the sidebar button, ⌘K/Ctrl+K, or by typing a printable key while the page has focus.
- Top-anchored dialog ≈ 620px wide, 2px border, hard shadow. Input row with search icon and `Esc`
  key hint. Group label "TOOLS". Rows: category icon tile, bold name, muted description; the active
  row is filled with the accent yellow and shows a `↵` glyph. Footer: `↑ ↓ navigate`,
  `Enter open`, "● 546 TOOLS · RUNS LOCALLY".

## 7. Interaction states

- `.press` cards: hover lifts (−2px, −2px) and grows the hard shadow from 4px to 6px; active pushes
  (+3px, +3px) with a 1px shadow. 90ms with `cubic-bezier(.2,.8,.2,1)`.
- `.btn`: 36px tall, 2px border, hover −1px lift + 4px shadow, active +2px with no shadow, disabled
  40% opacity.
- `.field` focus: 3px 3px 0 hard shadow in the focus blue (`--focus`), no outline ring;
  `aria-invalid` turns border and shadow red.
- `prefers-reduced-motion` disables the transforms/animations.

## 8. URL structure

See `route-inventory.md`. Key facts: trailing slashes everywhere; categories at `/{category}/`;
every tool at `/tools/{slug}/`; locale-prefixed copies (`/{lang}/…`).

## 9. Differences planned for Notebook Kit

- Own brand (name, logo, copy); no sponsor blocks, "Buy me a coffee", user-count claims or author
  contact details. The freed hero right column hosts "Recently used" and "Favorites" instead.
- "Career" is a sponsored page with no tools, so it is omitted.
- No language selector initially (English only); i18n can be added later.
- Planned tools are visible in the catalogue but clearly labelled "Planned" and their pages state
  that the tool is not available yet. Nothing is shown as working unless it is implemented and
  tested.

## 10. Limitations of this audit

- Hover and pressed states were taken from the stylesheet rules rather than captured visually.
- Only three tool pages were opened interactively (JSON Formatter, Image Compressor, and the
  search palette over a tool page); the internal UI of the other 543 tools was not inspected. Their
  feature sets are inferred only from the reference card name/description and will be specified
  per tool in `docs/tool-specs.md` before implementation.
- The settings, recent and favourites pages are client-rendered and were fetched but not explored
  in depth; Notebook Kit designs these from the shared component language.
- Per-tool "keywords" ("Also useful for") were only sampled; Notebook Kit writes its own keywords.
- Tool descriptions in `reference-data/` are the reference's copy and are used only as an audit
  record. Registry descriptions are Notebook Kit's own.
