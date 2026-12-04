# Webflow publish checklist (January)

The technical changes to apply in WeLink's Webflow when the approved staging site goes live.
Source: plan v2 (4 Dec), "Webflow settings and AI crawlability", plus the gaps found in
[`audit/02-audit-vs-plan.md`](../audit/02-audit-vs-plan.md).

Webflow publishes the whole site at once, so batch everything below into one publish, together
with the WEB-004 Meta pixel cleanup.

## Before publish: settings

| # | Item | Where in Webflow | Value / file |
| --- | --- | --- | --- |
| 1 | Global canonical | Site settings > SEO > Global canonical tag URL | `https://www.welink.com` |
| 2 | Webflow subdomain | Site settings > SEO > Disable Webflow subdomain indexing | On. Also note the subdomain name here: it couldn't be found from outside. |
| 3 | robots.txt | Site settings > SEO > Indexing | [`agentic/robots.txt`](../agentic/robots.txt), once Dennis decides on training bots |
| 4 | Sitemap | Site settings > SEO > Auto-generate sitemap | Keep on |
| 5 | Site-wide schema | Site settings > Custom code > Head | [`agentic/schema/sitewide.html`](../agentic/schema/sitewide.html) |
| 6 | Default Open Graph image | Site settings > SEO / each page's Open Graph | 1200×630 JPG or PNG. **0 of 73 pages have one today.** |
| 7 | llms.txt | Site settings > SEO > LLMs.txt | Suraj's V4, uploaded last, once pages match |
| 8 | 301 redirects | Site settings > Publishing > 301 redirects | [`agentic/redirects.csv`](../agentic/redirects.csv) (31 rows) |

## Per page

| # | Item | Where |
| --- | --- | --- |
| 9 | Page schema | Page settings > Custom code > Inside `<head>`: the matching file in [`agentic/schema/`](../agentic/schema/). One route per page: never also a Webflow schema field. |
| 10 | Title (50–60 chars, topic first, WeLink last) and description (~150 chars) | Page settings > SEO, from the staging drafts |
| 11 | Open Graph title, description, image | Page settings > Open Graph |
| 12 | Turn off "Index this page" | `/search`, `/campaign-landing` (after Akshay confirms), old legal agreement versions |
| 13 | Remove password | `/faqs` |
| 14 | Article schema | Articles template > Page settings > Custom code: [`article-schema-embed.html`](article-schema-embed.html) |
| 15 | Alt text | Asset panel (fixes every use of an image) for meaningful images; mark decorative ones as decorative |

## Tracking (GTM `GTM-PS3LL28` and site custom code)

| # | Item |
| --- | --- |
| 16 | Remove the Universal Analytics tag `UA-147073166-1` (dead since July 2024) |
| 17 | Two GA4 properties fire (`G-6VPP38RC3S`, `G-2NZKWM8XVT`): confirm which one is in use |
| 18 | Meta Pixel `207152496856994` is hard-coded in the site head *and* in GTM: keep one (WEB-004) |
| 19 | GA4 channel group for AI referrals: chatgpt.com, perplexity.ai, claude.ai, gemini.google.com, copilot.microsoft.com |
| 20 | Cookie banner: "Privacy Policy" link → `/privacy` (today it points to `/network-management-policy`) |

## Outside Webflow

| # | Item | Who |
| --- | --- | --- |
| 21 | Cloudflare sits in front of the site. Check Security > Bots: AI bot blocking must match the robots.txt decision, and Cloudflare's "managed robots.txt" must be off, or it will prepend its own rules to Webflow's file. | Whoever holds Cloudflare access (Jason?) |
| 22 | Crawler logs: Cloudflare's AI crawler report (AI Crawl Control / AI Audit) shows GPTBot, ClaudeBot and the others hitting the site. That answers the plan's "crawler hits need server or CDN logs" without extra setup. | Same |
| 23 | Submit the sitemap in Search Console and Bing Webmaster Tools | Suraj |

## After publish: checks

Run [`audit/crawl.py`](../audit/crawl.py) again and compare with the 4 Dec baseline. Then:

- `curl -A "GPTBot"` on `/`, `/plans`, `/faqs`, `/welink-business`, `/apartments`: answer text in the HTML.
- Rich Results Test and Schema Markup Validator on one page per template.
- Read `/robots.txt`, `/sitemap.xml`, `/llms.txt` on www.welink.com.
- Every redirect in `redirects.csv` returns 301 to a 200.
