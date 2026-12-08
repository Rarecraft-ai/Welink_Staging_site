# Webflow publish checklist: technical

Every technical item from the plan (Version 3, 7 Dec: "Webflow settings and AI crawlability", site-wide fixes, redirects), with the file in this repo that holds it and where it goes in Webflow. Content (page copy, titles, descriptions, header and footer wording) is in Suraj's drafts and is not covered here.

Run `node build/build.mjs && node build/check.mjs` first: technical issues must be 0. `site/check-report.md` lists the content issues still open.

## Site settings (once)

| # | Item | Where in Webflow | Source in repo | Status |
|---|---|---|---|---|
| 1 | Global canonical | Site settings > SEO > Global canonical tag URL: `https://www.welink.com` | Matches the canonical the review site puts on every page | Ready |
| 2 | Webflow subdomain | Site settings > SEO > Disable Webflow subdomain indexing: **on** (welink-stg.webflow.io shows up in GA4) | n/a | Ready |
| 3 | robots.txt | Site settings > SEO > Indexing > robots.txt: paste the file. No Sitemap line: Webflow adds it | [agentic/robots.txt](../agentic/robots.txt) | Training bots wait on Dennis |
| 4 | Sitemap | Site settings > SEO > Sitemap: keep auto-generate **on** | Target list: `/sitemap.xml` on the review site | Ready |
| 5 | Site-wide schema | Site settings > Custom code > Head code: paste the file | [agentic/schema/sitewide.html](../agentic/schema/sitewide.html) | Description waits on Dennis |
| 6 | llms.txt | Site settings > SEO > LLMs.txt: upload the file last, once the pages match | [agentic/llms.txt](../agentic/llms.txt) (built from facts.json) | Reconcile with Suraj's V4 |
| 7 | Open Graph image | Upload `src/assets/og/welink-og.png` to Assets, then set it as the default Open Graph image in Site settings and on each page below | [src/assets/og/welink-og.png](../src/assets/og/welink-og.png) | Placeholder until Claire's brand image |
| 8 | 301 redirects | Site settings > Publishing > 301 redirects: one rule per row | [agentic/redirects.csv](../agentic/redirects.csv) | Rows marked [CONFIRM] need an answer |

## Per page

| # | Item | Where in Webflow | Source in repo |
|---|---|---|---|
| 9 | Page schema | Page settings > Custom code > Inside `<head>`: paste the file with the same name as the page slug. One route per page: never also fill Webflow's schema field | [agentic/schema/](../agentic/schema/) (Las Vegas, Phoenix, both LA pages, Business, Contact, and the 6 refreshed articles; Plans, Where we serve, Apartments and How to order are ready for when the pages exist) |
| 10 | FAQPage schema | Same, on /faqs | Add `agentic/faqs.json` from the approved FAQ copy, then run `python agentic/build_schema.py` |
| 11 | Turn off indexing | Page settings > SEO > "Index this page": **off** for every path in the list | [agentic/noindex.txt](../agentic/noindex.txt) |
| 12 | Open Graph | Page settings > Open Graph: title, description, image on every page touched | Same title and description as SEO; image from #7 |
| 13 | Article dates | When an article is refreshed, add its date to `articles_updated` in facts.json and rebuild its schema | [agentic/facts.json](../agentic/facts.json) |
| 14 | /faqs password | Page settings > Password protection: **off** | n/a |

## Site-wide fixes in shared components

| # | Item | Where | Status |
|---|---|---|---|
| 15 | Cookie banner "Privacy Policy" link to `/privacy` (not /network-management-policy) | Cookie banner component | Applied on the review site |
| 16 | `lang="es"` on Spanish text | /lacounty: select each Spanish paragraph > Settings > Custom attributes > `lang` = `es` (4 blocks) | Applied on the review site |

## After publish (plan: "How we check it")

- View source and `curl -A "GPTBot"` on /, /plans, /faqs, /welink-business and /apartments: the answer text must be in the HTML.
- Rich Results Test and Schema Markup Validator on each page type.
- Read /robots.txt, /sitemap.xml and /llms.txt on www.welink.com. The sitemap should match this repo's target list.
- Submit the sitemap to Search Console and Bing Webmaster Tools.
- GA4: channel group for chatgpt.com, perplexity.ai, claude.ai, gemini.google.com, copilot.microsoft.com.
- Re-run the scorecard and the 30 buyer questions.

## Decisions still open (technical)

- Training bots, allow or block (robots.txt): Dennis.
- One-line description (schema, llms.txt): Dennis.
- Redirect targets marked [CONFIRM], including the live Tucson URL: Aakash.
- /campaign-landing noindex: Akshay. Streaming pages 301 to /plans: decided on the 7 Dec call (not in the redirect list yet).
- /service-agreement-123 and the old agreements noindex: WeLink legal.
- Support hours say "MST" for Las Vegas, which is on Pacific time: Kelly.
- Fact Sheet rows still marked "to confirm" or TBD, kept out of schema and llms.txt until answered: taxes included on home prices (Dennis), LA business eligibility map (David Criswell), apartment setup time (David Criswell or Eric Winn), online payment per market, referral amounts. The full list is `_confirm` in [agentic/facts.json](../agentic/facts.json).
- Logo: SVG today; a PNG of at least 112x112 is safer for Google.
