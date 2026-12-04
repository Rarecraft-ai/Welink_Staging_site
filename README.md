# WeLink website: staging and agentic-readiness

Working repo for the WeLink (welink.com) website engagement. The live site runs on Webflow.
Everything is designed, written and approved here first, then built in Webflow.

## Scope

1. Make the live site agentic-ready: structured data (JSON-LD), robots.txt, llms.txt,
   HubSpot tracking and forms, sitemap and canonical hygiene, semantic HTML.
2. Content audit of the live site, then updated copy.
3. A few new pages.
4. Design changes.

## Folders

| Folder | What goes in it |
| --- | --- |
| `staging/` | Claude Design clone of the live site. This is what the client reviews and approves. |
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
