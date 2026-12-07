# Route inventory

## Reference (jellykit.site), verified from sitemap.xml and navigation

| Route | Purpose | In sitemap | Notes |
| --- | --- | --- | --- |
| `/` | Dashboard / homepage | yes | |
| `/images/` … `/media/` (12) | Category pages | yes | images, pdf, data, developer, text, design, files, utilities, business, social, security, media |
| `/career/` | Sponsored "category" | no | No tools; sidebar count "1" is a sponsor |
| `/tools/{slug}/` | Tool page | yes (546) | Full slug list in `tool-inventory.md` |
| `/recent/` | Recent files & tools | no | Disallowed in robots.txt |
| `/favorites/` | Pinned tools | no | Disallowed in robots.txt |
| `/settings/` | Preferences | no | Disallowed in robots.txt |
| `/privacy/` | Privacy explanation | yes | |
| `/contact/` | Contact | yes | |
| `/{lang}/…` | Localised copies | yes | Not implemented in Notebook Kit v1 |

## Notebook Kit

All routes use trailing slashes (`trailingSlash: true`) to match the reference.

| Route | Rendering | Data source |
| --- | --- | --- |
| `/` | Static (server) shell + client islands for recent/favourites | Tool registry |
| `/{category}/` | Static, `generateStaticParams` over the 12 categories | Tool registry |
| `/tools/{slug}/` | Static, `generateStaticParams` over all registry slugs; tool UI is a lazily-loaded client module | Tool registry + tool module |
| `/recent/` | Client (IndexedDB) | Dexie |
| `/favorites/` | Client (IndexedDB) | Dexie |
| `/settings/` | Client | Zustand (persisted) |
| `/privacy/` | Static | — |
| `/contact/` | Static | Site config |
| `/sitemap.xml` | Generated | Registry (implemented tools only get priority 0.8; planned 0.3) |
| `/robots.txt` | Generated | Disallows `/recent/`, `/favorites/`, `/settings/` |
| `/manifest.webmanifest` | Generated | Site config |
| anything else | `not-found.tsx` | — |

Unknown category or tool slugs call `notFound()`.

Category slugs, tool slugs and category membership in Notebook Kit are identical to the
reference so that the catalogue can be cross-checked mechanically (`npm run audit:check`).
