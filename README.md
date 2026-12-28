# WeLink website: staging and agentic-readiness

Working repo for the WeLink (welink.com) website engagement. The live site runs on Webflow.
Everything is designed, written and approved here first, then built in Webflow.

## Scope

1. Make the live site agentic-ready: structured data (JSON-LD), robots.txt, llms.txt,
   HubSpot tracking and forms, sitemap and canonical hygiene, semantic HTML.
2. Content audit of the live site, then updated copy.
3. A few new pages.
4. Design changes.

## Review site (Netlify or Vercel)

Every push to `main` rebuilds the review site. That's the link WeLink gets. It is not welink.com:
the approved pages are rebuilt in Webflow in January.

It starts as an exact copy of the live site, so every change (brand, copy, layout) shows up
side by side against the real thing.

```
welink.com --node build/snapshot.mjs--> src/pages/*.html  (73 pages)
                                        src/assets/       (WeLink's CSS, logos, brand.css)
                                              |
                                  node build/build.mjs
                                              v
                                            site/  --Netlify--> review URL
```

- **Refresh the copy from the live site:** `node build/snapshot.mjs`, then `node build/build.mjs`.
  This overwrites `src/pages/` and `src/assets/css/`, so do it before editing pages, not after.
- **Brand:** the site carries the brand kit "Clean line" ([docs/brand-clean-line-on-site.md](docs/brand-clean-line-on-site.md)).
  The look is in [`src/assets/brand.css`](src/assets/brand.css), the wording, logos and drawings
  in [`build/brand.mjs`](build/brand.mjs), the kit's files in `src/assets/kit/`.
  `BRAND=off node build/build.mjs` builds the plain copy of the live site.
- **Clean line design pages:** the website design (Claude design project "WeLink website · Clean line",
  built to Claire's brand kit Draft 3) is kept in `design/clean-line/`: one `<Name>.dc.html` per page,
  the shared Header and Footer, and `welink-site.css`. `node build/import-design.mjs` turns it into
  `src/canvas/` (20 pages) and `src/assets/welink-site.css`. To take a newer design, replace the
  files in `design/clean-line/` and re-run it. On the same URL these pages replace the snapshot page;
  the technical layer (canonical, noindex, schema, Open Graph) still applies. At build time
  [`build/media.mjs`](build/media.mjs) adds the live site's leadership photos and customer videos
  (from `src/canvas/media.json`; `node build/extract-media.mjs` refreshes it), and
  [`build/kit.mjs`](build/kit.mjs) adds the Banana Grotesk font files and the "Not here yet" address
  check. `BRAND=off` ignores these pages. Kit files are in `src/assets/brand-kit/`.
- **Copy or layout changes on one page:** edit that file in `src/pages/`.
- **Preview locally:** `node build/dev.mjs`, then open http://localhost:3000. It rebuilds and
  reloads the page every time a file in `src/`, `build/` or `agentic/schema/` changes. Deploy to
  Netlify only when you want to share.
- **Change a price or fact in the schema:** edit [`agentic/facts.json`](agentic/facts.json), run
  `python agentic/build_schema.py`, commit both.

### Proposed pages are Claire's HTML (16 Dec)

The 19 pages and the blog article in `src/proposed/` are Claire's HTML from `welink-site-pages-draft.zip` and
`welink-fixed-wireless-article.html`, copied as given. Only these changes were made: font and media-kit file
paths point to `src/assets/clean-line/fonts/` and `src/assets/media-kit/`; the C2PA metadata blob is stripped
from the inline logos; the Business page's `/privacy-policy` link is `/privacy`. The build keeps each page's own
JSON-LD (no second copy from `agentic/schema/`) and swaps its canonical and robots tags for the review site's.
`content/*.md` are text extracts of these pages. The zip's `streaming-tv` is built at the live URL
`/streaming-services-marketplace`. To change a page, edit its HTML here, then regenerate its `content/` file.

### One stylesheet and one template (20 Dec, frontend design draft)

Every page in the Proposed view now shares one structure:

- **`src/assets/site.css`** is the only stylesheet for the proposed pages. It has three cascade layers:
  `base` (the shared components lifted out of the pages' inline CSS), `page` (a page's own
  `<style>@layer page{...}</style>`, for parts only that page has) and `system` (the structure rules,
  which win). Change shared styling here, not in a page.
- **System rules:** the H1 sits at the same height on every page (top-aligned hero, fixed offset under
  the header); sales pages (`body.t-sales`) fill the first screen, help and company pages
  (`body.t-compact`) use a compact hero; blue-tint sections are rounded islands; two white sections
  never stack their padding; the brand kit's type scale (56/40, 40/32, 22/20, 18/16, 14 minimum);
  the breadcrumb is the one label above the H1; FAQs in one column; arrows only on "Check your
  address"; plan cards stack on phones everywhere; no scroll-reveal (motion stays in the drawings).
- **`build/template.mjs`** sets the pages that have no Claire page (the legal agreements and policies,
  the blog and its articles) in the same header, footer, column and type, using the live snapshot's
  content. Header, footer and the closing call to action come from `src/proposed/about-us.html`.

### Two views: Proposed and Current (10 Dec)

The review site is built twice, and a small switch at the bottom left of every page jumps between them:

- **Proposed** (`/welink-business`, `/apartments`, ...): the new pages from `src/proposed/` where one
  exists, otherwise the live snapshot. This is the view WeLink reviews.
- **Current** (`/current/welink-business`, ...): the live snapshot as it is. Links stay inside
  `/current`. Pages that are new in Proposed (`/apartments`, `/faqs`) show a short "not on the live
  site yet" note.

New and redesigned pages (Suraj's content workstream) go in `src/proposed/<url>.html`. They are
built from the Clean line wireframe canvas: the canvas source is in `content/wireframes/`, the
approved copy in `content/<page>.md`, and the kit's stylesheet, images and menu script in
`src/assets/clean-line/`. Only `/proposed` pages go in the target sitemap.

What the snapshot removes: analytics and ad tags, the Amazon Connect chat, reCAPTCHA, the
accessibility overlay and Google Places autocomplete (so the hero address box is empty). The build
switches every form off, so nothing is sent to WeLink's systems. Images and fonts load from
WeLink's Webflow CDN. Each page gets `noindex`, a canonical to welink.com, Open Graph tags where
the page has none, and its JSON-LD from `agentic/schema/` where one exists (matched by the last part
of the URL). The build also applies the plan's technical fixes: redirects from
`agentic/redirects.csv` (those pages are not built), the cookie banner link to `/privacy`,
`lang="es"` on Spanish text, plus `/llms.txt` and a target `/sitemap.xml` (everything except
redirects and `agentic/noindex.txt`).

- **Check the site:** `node build/check.mjs` after a build. Technical issues must be 0 (Netlify
  won't deploy otherwise); content issues for the page drafts are listed in `site/check-report.md`.
- **Publishing to Webflow:** follow [docs/webflow-publish-checklist.md](docs/webflow-publish-checklist.md).

The first version of the review site was a Claude Design rebuild (`staging/`, built with
`build/build-dc.mjs`). It didn't match the live look, so it's no longer used.

## Folders

| Folder | What goes in it |
| --- | --- |
| `src/` | The review site's source: snapshot of the live pages, WeLink CSS, `brand.css`. |
| `staging/` | Old Claude Design rebuild. Kept for reference, not built. |
| `build/` | `snapshot.mjs` (copy live site), `build.mjs` (make `site/`), `dev.mjs` (localhost), `check.mjs` (plan checks), `og/` (Open Graph card). |
| `site/` | Build output. Not committed; Vercel builds it. |
| `audit/` | Crawl data, page inventory, content audit, technical/SEO findings for the live site. |
| `content/` | Approved copy per page (markdown), including new pages. |
| `agentic/` | robots.txt, llms.txt, llms-full.txt, JSON-LD per template, sitemap notes. |
| `webflow/` | Build specs: CMS collections, components, class naming, page-by-page handoff. |
| `docs/` | Decisions and the client approval log. |

## Workflow

1. **Audit** the live site (`audit/`): URL inventory, metadata, headings, existing schema,
   robots/sitemap, redirects, HubSpot setup.
2. **Content audit** (`audit/`): each page marked keep, rewrite, merge or remove; list of new
   pages. Wrong facts get fixed here.
3. **Agentic spec** (`agentic/`): crawler rules, llms.txt, schema per page template.
4. **Design and copy** in `staging/` and `content/`, sent to the client for approval.
5. **Webflow build** from approved pages, with the agentic layer included (`webflow/`).

## Staging clone

Rebuilt 4 Dec 2026 in Claude Design from the live site.

- `staging/*.dc.html`: one file per page (`Main` = home).
- `staging/Header`, `Footer`, `Faq`, `CityBody`: shared blocks imported by every page.
- `staging/canvas.json`: canvas layout for Claude Design.

Facts are copied as they appear live, wrong ones included. Photos are placeholders.
Not copied: /faqs (password-protected), legal agreements, articles, Dallas, Schuylkill Haven.

## Webflow constraints to keep in mind

- robots.txt is editable in Webflow site settings.
- JSON-LD goes in custom code (site-wide or per page); CMS pages can bind fields into it.
- llms.txt is set in Site settings > SEO > LLMs.txt.
- Cloudflare sits in front of Webflow: its bot settings can override robots.txt.

## Plan and status

The working plan is [`docs/2026-12-04 WeLink agent-ready plan v2.pdf`](docs/): staging site to
WeLink around 14-15 Dec, feedback over the holidays, publish in January. Technical work:
[`audit/02-audit-vs-plan.md`](audit/02-audit-vs-plan.md) and
[`webflow/publish-checklist.md`](webflow/publish-checklist.md).
