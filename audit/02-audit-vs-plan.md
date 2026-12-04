# Crawl audit vs plan v2: what's covered, what's new

**Date:** 4 Dec 2026 · Compares the 4 Dec crawl ([`01-live-site-audit.md`](01-live-site-audit.md)) with the plan
([`docs/2026-12-04 WeLink agent-ready plan v2.pdf`](../docs/)). Technical workstream only.

## 1. Plan items the crawl confirms

| Plan item | Crawl result (4 Dec) |
| --- | --- |
| No canonical tags | 0 of 73 pages |
| No schema | 0 of 73 pages have JSON-LD |
| robots.txt is one line | Confirmed: `Sitemap:` only |
| llms.txt not live | 404 |
| /faqs password-protected | 401 |
| "Nationwide" in metadata | About, business, how it works, careers; contact says "anywhere in the U.S." |
| "Campaign Landing" title, /untitled live | Both live and in the sitemap |
| Sitemap has closed markets, /search, old agreements | 73 URLs, including all of these |
| Cookie banner links to /network-management-policy | Confirmed |
| Phone (833) 512-0794 on sign-up | Confirmed on signup.welink.com |

## 2. Gaps the plan marks "not checked" (now checked)

| Item | Result |
| --- | --- |
| **Open Graph** | `og:title`, `og:description` present on main pages. **`og:image` on 0 of 73 pages.** Link previews in chat apps and AI tools show no image. Needs a default image site-wide. |
| **Webflow subdomain** | Can't be checked from outside: `welink.webflow.io` belongs to an unrelated coworking company in Bilbao. Look up WeLink's subdomain in Webflow (Site settings > General) and check it's not indexable. |
| **AI bot access** | GPTBot, ClaudeBot, PerplexityBot, OAI-SearchBot, Google-Extended, Googlebot and CCBot all got a 200 with full content. This is the baseline for the "bot fetch" check. |

## 3. New findings, not in the plan

| # | Finding | Why it matters | Fix | When |
| --- | --- | --- | --- | --- |
| 1 | **31 linked URLs return 404**: ~20 old WordPress article URLs at root level, 2 date-based URLs, `/washington-dc`, `/press`, `/frequently-asked-questions`, `/e-sign-act-di`, 2 old press posts | Links inside the articles dead-end; old URLs that AI tools and other sites still cite go nowhere | 301 map in [`agentic/redirects.csv`](../agentic/redirects.csv) (adds to the plan's 3 redirects) | At publish |
| 2 | **Cloudflare sits in front of Webflow** | (a) Cloudflare can block AI bots or prepend its own robots.txt, overriding what we set in Webflow. (b) Its AI crawler report answers the plan's open point that "crawler hits need server or CDN logs". | Check bot settings; use the Cloudflare crawler report as the log source | Before publish; the logs can start now |
| 3 | **Tracking clutter**: dead Universal Analytics tag, two GA4 properties, Meta Pixel both hard-coded and in GTM | Double counting; the GA4 AI-referral channel needs one clean property | Remove UA; pick one GA4; keep one Pixel (WEB-004) | At publish |
| 4 | **HubSpot isn't installed** (not on page, not in GTM). All forms are native Webflow forms. | The plan doesn't mention HubSpot. If HubSpot is in scope, the new business and apartments forms should be built for it from the start. | Decide scope (see below) | Decision now |
| 5 | **Alt text missing on 897 of 1,049 images** | Bigger than the plan suggests: whole pages have none (careers, network homes, contact, blog) | Fix in the asset panel, which updates every use at once | With each rebuilt page; rest at publish |
| 6 | **Article descriptions are templated**: 20 of 28 share one of 4 boilerplate descriptions | Weak signal for which article answers what | New descriptions for the 6 refreshed articles | January |
| 7 | **Legal pages**: 4 have no H1; 6 other phone numbers appear in agreements | Agents reading the agreements find other numbers | Flag to WeLink legal; out of scope for us to edit | Note in [CONFIRM] list |
| 8 | `/media-kit` H1 reads "WeLinkMedia Kit" (missing space) | Minor | Fix in staging | With supporting pages |
| 9 | `http://welink.com` takes 2 redirect hops to `https://www.welink.com/` | Minor | Cloudflare redirect rule, if anyone touches Cloudflare | Optional |

## 4. Corrections to the 4 Dec crawl report

- **llms.txt:** Webflow does support it natively (Site settings > SEO > LLMs.txt), as the plan says. The repo README said a proxy was needed. Fixed.
- **Cookie consent:** a cookie banner does exist. The crawl report said none was found. Fixed.
- **Open questions** in the crawl report are mostly answered by the plan and Fact Sheet: markets (3, Dallas and Schuylkill Haven closed, DC out), canonical phone (844) 285-9434, prices. Still open: form routing, HubSpot, Cloudflare access.

## 5. Decisions this adds for the technical workstream

1. **HubSpot: in scope or not?** If yes: tracking code site-wide, and the business, apartments and contact forms routed to HubSpot (embedded forms or Webflow→HubSpot integration). This affects how the new forms are built in staging. Owner: Aakash with Claire (SOW).
2. **Redirect targets** for `/press` and the two old press posts: `/about-us` is the default in the CSV. Owner: Aakash.
3. **Cloudflare access**: who holds it (Jason?), so bot settings and crawler logs can be checked. Owner: Aakash.
4. **Training bots**: the robots.txt draft groups GPTBot, ClaudeBot and Google-Extended with Applebot-Extended, CCBot and meta-externalagent, so one decision covers all six. Owner: Dennis.

## 6. What's built in the repo for the technical workstream

| File | What it is |
| --- | --- |
| [`agentic/facts.json`](../agentic/facts.json) | Every fact the schema states, in one place, with a `_confirm` list |
| [`agentic/build_schema.py`](../agentic/build_schema.py) | Builds the schema snippets from `facts.json`, so prices can't drift between pages |
| [`agentic/schema/`](../agentic/schema/) | Paste-ready JSON-LD: site-wide, 3 market pages, LA County, business, apartments, plans, where we serve, how to order, contact. FAQ is built once the approved FAQ copy is exported to `agentic/faqs.json`. |
| [`agentic/robots.txt`](../agentic/robots.txt) | Draft robots.txt, training-bot section pending Dennis |
| [`agentic/redirects.csv`](../agentic/redirects.csv) | 31 redirects with today's status of each source and target |
| [`webflow/publish-checklist.md`](../webflow/publish-checklist.md) | Every setting for the January publish, in order |
| [`webflow/article-schema-embed.html`](../webflow/article-schema-embed.html) | Article schema for the Webflow CMS template |
