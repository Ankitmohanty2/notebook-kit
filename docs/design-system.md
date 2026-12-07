# Design system

Values marked **(ref)** were read from the reference production stylesheet
(`/_next/static/chunks/*.css`) on 2026-12-04. Notebook Kit uses the same token names so the
visual language matches, and defines them once in `src/app/globals.css`. Tailwind exposes them
through `@theme inline`.

## Character

Warm "paper and ink" neo-brutalism: flat fills, 2px ink borders, hard offset shadows (no blur),
heavy uppercase display type, monospace overlines and counts, one pastel colour per category.
No gradients, no glass, no blur, no illustrations beyond simple geometric previews.

## Colour tokens

| Token | Light (ref) | Dark (ref) | Use |
| --- | --- | --- | --- |
| `--paper` | `#eee9df` | `#1b1b1a` | Page background |
| `--paper-2` | `#ece6da` | `#151515` | Sidebar / recessed areas |
| `--surface` | `#f8f5ee` | `#232321` | Cards, dialogs |
| `--surface-2` | `#e4ddd0` | `#2c2c2a` | Hover fill, segmented background |
| `--field` | `#faf7f1` | `#181817` | Inputs, editors |
| `--ink` | `#2b2a27` | `#dcd8cf` | Text, borders |
| `--ink-2` | `#4a463f` | `#bcb7ac` | Secondary text |
| `--ink-3` | `#6b665c` | `#99938a` | Muted text |
| `--ink-4` | `#9a958a` | `#6c675e` | Disabled / placeholder |
| `--line-soft` | ink @ 14% | ink @ 16% | Hairlines inside cards |
| `--line-mid` | ink @ 30% | ink @ 34% | Dashed borders |
| `--hover` | ink @ 5.5% | ink @ 7% | Row hover |
| `--shadow-color` | `#3a3833` | `#8f8a80` | Hard shadows |
| `--accent` / `--focus` | `#3554f5` | `#8ea2ff` | Links, focus shadow |
| `--success` | `#12804a` | `#5fd99a` | |
| `--warning` | `#9a6500` | `#f2c14e` | |
| `--danger` | `#d4291b` | `#ff7a6e` | |

### Category colours (ref)

| Category | Var | Light | Dark |
| --- | --- | --- | --- |
| Images | `--blue` | `#8196f5` | `#6177d9` |
| PDF | `--coral` | `#fa9387` | `#dd7468` |
| Data | `--acid` | `#c9f07a` | `#acd45a` |
| Developer | `--lavender` | `#c9bcf5` | `#ac9ed9` |
| Text | `--yellow` | `#fadd7c` | `#ddc15c` |
| Design | `--pink` | `#faaccf` | `#dd8eb2` |
| Files | `--mint` | `#8be4b6` | `#6bc798` |
| Utilities | `--orange` | `#fab775` | `#dd9955` |
| Business | `--tan` | `#dcb996` | `#bf9c77` |
| Social | `--rose` | `#fa89ba` | `#dd6a9c` |
| Security | `--cyan` | `#7cdbe4` | `#5cbec7` |
| Media | `--magenta` | `#e788f5` | `#ca69d9` |

Any element with `data-cat="<category>"` sets `--cat`; components read `var(--cat)`. Text on a
category fill is always `#111` (`--on-cat`) in both themes. The brand accent (`--cat` default) is
`--yellow`.

## Typography

| Role | Family | Size / weight / tracking | Ref class |
| --- | --- | --- | --- |
| Body | Inter Variable | 14px / 400 / normal, line-height 1.45 | `body` |
| Display (hero) | Inter Variable | 56–76px / 900 / −0.045em, uppercase, lh 0.9 | `.display` |
| Headline (section) | Inter Variable | 24–40px / 850 / −0.03em, uppercase, lh 0.95 | `.headline` |
| Card title | Inter | 16px / 900 / −0.02em, uppercase, lh 1.1 | |
| Compact title | Inter | 13.5px / 800 / −0.01em | |
| Description | Inter | 13px / 400, lh 1.375, `--ink-2` | |
| Label / overline | Mono | 11px / 700 / +0.08em, uppercase, `--ink-2` | `.label` |
| Format tag | Mono | 9.5px / 900, uppercase, 1.5px border, radius 3px | |
| Count | Mono | 11px (sidebar) to 28px (stats) | |

Font feature settings `"cv11", "ss01", "ss03"` (ref). Inter is loaded with `next/font` (self
hosted, variable). Mono stack: `ui-monospace, "SF Mono", "JetBrains Mono", Menlo, Consolas, monospace`.

## Spacing, radius, borders, shadows

- Spacing: Tailwind default 4px scale (`--spacing: .25rem`, ref). Card padding 16px (`p-4`),
  compact cards 10px, grid gaps 12px, section spacing 48px (`mt-12`).
- Radius (ref): `--r-sm` 3px (tags), `--r` 6px (buttons, chips, icon tiles), `--r-lg` 10px (cards).
- Border width (ref): `--bw` 2px everywhere; dropzone 3px; format tags 1.5px.
- Shadows (ref, hard, no blur): `--sh-sm` 2px 2px, `--sh` 4px 4px, `--sh-lg` 6px 6px,
  `--sh-xl` 8px 8px, all in `--shadow-color`.
- Motion (ref): `--dur-fast` 90ms, `--dur` 150ms, `--dur-slow` 220ms, `--ease` cubic-bezier(.2,.8,.2,1).

## Sizes

| Element | Value |
| --- | --- |
| Sidebar width | 248px (ref `--sidebar-width`) |
| Header height | 56px (ref `--header-height`) |
| Content max width | 1180px |
| Button | 36px tall, 0 14px padding, 13px/700 (ref `.btn`); large 46px, 15px/800 |
| Chip | min 30px, 2px 10px padding, 12px/650 (ref `.chip`) |
| Input | 36px tall, `--field` background, 2px border |
| Icon tiles | 16px (sidebar), 32px (compact card, tool header), 40px (grid card) |
| Tool settings rail | 300px |
| Status bar | 28px |

## Breakpoints (ref, Tailwind v4 defaults)

`sm` 640px, `md` 768px, `lg` 1024px, `xl` 1280px, `2xl` 1536px. Sidebar appears at `lg`; bottom tab
bar below `lg`. Tool settings rail moves under the editor below `lg`.

## Component recipes

| Component | Recipe |
| --- | --- |
| `.card` | surface, 2px ink border, radius 10px, `--sh` |
| `.press` | hover translate(−2px,−2px) + `--sh-lg`; active translate(3px,3px) + 1px shadow |
| `.btn` | 36px, 2px border, radius 6px; hover −1px + `--sh`; active +2px no shadow; disabled 40% |
| `.btn-primary` | ink fill, paper text, `--sh-sm` |
| `.btn-secondary` | surface fill, ink text, `--sh-sm` |
| `.btn-accent` | `--cat` fill, `#111` text (Notebook Kit addition used for brand CTAs) |
| `.chip` / `.chip-on` | surface pill; on = ink fill |
| `.field` | field bg, 2px border; focus = 3px hard shadow in `--focus`; invalid = danger |
| `.dropzone` | 3px border, `--cat` at 20% over surface, 45° stripes, `--sh-lg` |
| `.mark` | inline `--cat` fill, 2px border, `--sh`, used for one emphasised word |
| `.label` | mono overline |
| `.local-note` | mono uppercase note with a mint dot |

## States

Every interactive component implements: default, hover (lift), focus-visible (hard focus shadow,
never removed), active (press), disabled (40% opacity, no transform), loading (spinner + `aria-busy`,
label kept), error (danger border/shadow + message with `role="alert"`), success (success text,
`role="status"`). Transforms are disabled under `prefers-reduced-motion`.

## Theme

`html[data-theme="light"|"dark"]`, with "system" resolving through `prefers-color-scheme`. The
choice is stored in `localStorage` and applied by an inline script before first paint to avoid a
flash.

## Logo

Original mark: a 2×2 grid of rounded squares in four category colours (blue, coral, acid, yellow)
with an ink 2px outline arranged as a notebook with a spine — distinct from the reference's mark
by including a spine bar on the left and a page fold. Wordmark "NOTEBOOK KIT" in Inter 900, −0.04em.
