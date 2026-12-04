# welink.com live site audit

**Date:** 4 Dec 2026 · **Scope:** every URL in the live sitemap (73), plus links found on those pages that aren't in the sitemap (36) · **Method:** automated crawl (`audit/crawl.py`) plus manual checks of redirects, crawler access and tag manager

> **Read with [`02-audit-vs-plan.md`](02-audit-vs-plan.md)**, which compares these findings with the 4 Dec plan, corrects two points, and answers most of the open questions below.

Raw data: [`raw/pages.csv`](raw/pages.csv) (one row per page), [`raw/pages.json`](raw/pages.json) (full detail), [`raw/links_not_in_sitemap.json`](raw/links_not_in_sitemap.json), [`raw/robots.txt`](raw/robots.txt), [`raw/sitemap.xml`](raw/sitemap.xml).

---

## Summary

The site is reachable and fast, and AI crawlers aren't blocked. But it gives agents almost nothing structured to work with:

| Check | Result |
| --- | --- |
| Structured data (JSON-LD) | **0 of 73 pages** |
| Canonical tags | **0 of 73 pages** |
| `og:image` (link previews) | **0 of 73 pages** |
| Meta description | Missing on 35 of 73 (including all 5 city pages) |
| llms.txt / llms-full.txt | **Not present** (404) |
| robots.txt | Only a `Sitemap:` line. No crawler rules. |
| HubSpot | **Not installed**, not on page and not in GTM |
| Image alt text | 897 of 1,049 images have no alt text (86%) |
| AI crawler access | GPTBot, ClaudeBot, PerplexityBot, OAI-SearchBot, Google-Extended and CCBot all got a 200 with full content |
| FAQ page | `/faqs` is password-protected (401), so agents can't read it |

The biggest gains for agentic readiness are structured data, an llms.txt, a public FAQ, and consistent facts (phone number, coverage, pricing). After those come HubSpot and cleanup of the legal pages.

---

## 1. Crawl and access

**Hosting:** Webflow behind Cloudflare. HSTS is on, and pages are edge-cached (about 5-day surrogate cache).

**Redirects are mostly fine:**
- `http://` and the bare `welink.com` both 301 to `https://www.welink.com/`. `http://welink.com` takes 2 hops.
- Trailing slashes 301 to the version without a slash.
- Mixed-case URLs (`/About-Us`) return 404. That's normal for Webflow and low priority.

**robots.txt** (complete file):
```
Sitemap: https://www.welink.com/sitemap.xml
```
There are no `User-agent` rules, so everything is allowed by default. That works, but it states no explicit policy for AI crawlers, and utility pages (`/search`, `/untitled`) aren't excluded.

**AI crawlers:** I requested `/how-it-works` with the user agents of GPTBot, ClaudeBot, PerplexityBot, OAI-SearchBot, Google-Extended, Googlebot and CCBot. All got a 200 with the full page. Caveat: Cloudflare's bot rules check real crawler IP ranges, and these requests came from a normal network. **Confirm in the Cloudflare dashboard** (Security → Bots, and "AI Scrapers and Crawlers") that AI bot blocking is off, or set deliberately.

**Sitemap:** 73 URLs and valid. Problems:
- It includes pages that shouldn't be indexed: `/search`, `/untitled`, `/campaign-landing`, and 21 versioned legal agreements.
- It omits `/faqs` (password-protected, so correctly omitted) and there's no Washington DC page, even though the site links to one.

**Subdomains** (not on Webflow): `signup.welink.com` (Next.js, sign-up flow), `customer-portal.welink.com` (noindex), `my.welink.com`, `welink.aklamio.com` (referrals), `welink.breezy.hr` (careers). Agents that try to complete a sign-up land on `signup.welink.com`, which is out of scope for Webflow but worth knowing about.

---

## 2. Broken and missing pages

Links on the site point to pages that 404. The old WordPress-era URLs have no redirects.

| Linked URL | Status | Fix |
| --- | --- | --- |
| `/washington-dc` | 404 | Build the page, or redirect to the DC article |
| `/press` | 404 | Build a press page (there's press coverage to show), or remove the link |
| `/frequently-asked-questions` | 404 | 301 to `/faqs` |
| `/e-sign-act-di` | 404 | Fix the truncated link → `/e-sign-act-disclosure-and-consent` |
| `/2021/09/02/...` and `/2021/12/17/...` | 404 | 301 to `/articles/...` |
| ~20 old article slugs at root (e.g. `/how-to-boost-your-internet-speeds-at-home`) | 404 | 301 each to `/articles/<slug>` |
| `/welink-brings-nations-first-affordable-5g-broadband-...` | 404 | Article missing from the site. Restore or redirect. |
| `/welink-named-residential-broadband-internet-solution-provider-of-the-year-in-2021` | 404 | Article missing from the site. Restore or redirect. |
| `/faqs` | 401 (password) | Make public. It's the most useful page for agents. |

The full list is in [`raw/links_not_in_sitemap.json`](raw/links_not_in_sitemap.json). Most of these links are inside older articles, which shows those links were never updated after the WordPress migration.

---

## 3. On-page SEO

### Main pages

| Page | Title | Description | H1 | Notes |
| --- | --- | --- | --- | --- |
| `/` | OK (59) | OK (157) | OK | 84/163 images without alt |
| `/how-it-works` | OK | OK | "Wireless Fiber Internet" | Short (473 words) for the key explainer page |
| `/about-us` | OK | OK | OK | |
| `/careers` | OK | OK | "Work with us" | |
| `/contact-us` | OK | OK | OK | Only 205 words. No address or hours. |
| `/network-homes` | OK | OK | OK | All 34 images lack alt |
| `/welink-business` | OK | OK | OK | |
| `/blog` | OK | OK | "Our blog" | |
| `/lacounty` | OK (67) | Long (166) | OK | No `twitter:card` |
| `/media-kit` | Short | OK | "WeLinkMedia Kit" (missing space) | |
| `/phoenix`, `/las-vegas`, `/dallas-texas`, `/los-angeles-california`, `/schuylkill-haven-pennsylvania` | "Coverage Area X" (weak) | **None** | Same template | Near-duplicate pages (~710 words each). "Schuykill" misspelled in one title. |
| `/streaming-services-marketplace`, `/streaming-services-recommendations` | Weak | **None** | OK | ~100 words; content lives in a mybundle.tv iframe that agents can't read |
| `/campaign-landing` | "Campaign Landing" | None | OK | Should be noindex |
| `/search` | "Search Results" | None | OK | Should be noindex |
| `/untitled` | "Untitled" | None | Copies the home H1 | **Leftover page that's live and indexed.** Delete or noindex. |

### Articles (28)

- All have a title, description and one H1, and show a visible date and author. None have Article schema or `og:image`, so the date and author aren't machine-readable. Most are dated 2021–2022.
- Descriptions are templated: 20 articles share one of four boilerplate descriptions (e.g. "Discover everything about wifi. Expert insights, t...").
- Nearly every article image lacks alt text.
- Several are dated or off-topic for a broadband provider: COVID-19 at home, Spotify playlists, "9 best shows not on Netflix", "11 reasons we love the internet". These are candidates to cut, or to keep and noindex.
- The strongest articles for agents are the evergreen explainers: data caps, mesh wifi, speed tests, cord-cutting, receiver installation, and the "beginner's guide to WeLink wireless broadband".

### Legal (25 pages)

- 15 versioned home service agreements with SKU-like slugs (e.g. `/home-broadband-service-agreement-700-0-0-0-24-1-603`). Plus `/service-agreement-123` and a page titled with its own slug.
- 9 share the same H1. 4 have no H1.
- `/affordable-connectivity-program-terms-and-conditions` is **titled "Affordable Care Program"** (wrong). The ACP program ended in 2024.
- `/service-agreement` is 42,625 words on one page.
- All are indexable and in the sitemap. For agents, this is noise that could surface outdated terms. **Recommendation:** one legal hub with the current agreements; mark old versions noindex and remove them from the sitemap. Archived versions can stay reachable by URL if contracts reference them. Confirm with the client's legal team.

---

## 4. Structured data (JSON-LD)

There's none on any page. Recommended per template:

| Template | Schema |
| --- | --- |
| Site-wide | `Organization` (name, logo, `sameAs` social profiles, `contactPoint` with the support phone and email), `WebSite` |
| Home, plans | `Organization` + `Service` / `Offer` for each plan (speed, price, `areaServed`) |
| City pages | `Service` with `areaServed: City`, `BreadcrumbList` |
| `/faqs` (once public) | `FAQPage` |
| Business | `Service` (business internet) + `Offer` |
| Articles (CMS) | `Article` / `BlogPosting` (headline, datePublished, dateModified, author, image), `BreadcrumbList` |
| Careers | `Organization` + links to `JobPosting` on Breezy (or embed `JobPosting` if roles are listed) |
| Contact | `ContactPage` + `Organization.contactPoint` |

In Webflow: site-wide schema goes in the custom code head, static page schema in page settings, and CMS article schema in the collection template with bound fields.

---

## 5. Facts agents will repeat (accuracy and consistency)

Agents quote what's on the page, so contradictions get amplified.

| Fact | What the site says | Issue |
| --- | --- | --- |
| **Support phone** | (844) 285-9434 on 71 pages | `signup.welink.com` shows **833-512-0794**. Legal pages list 6 more numbers (866-261-6827, 866-784-2179, 866.939.5268, 866.861.7543, 888-225-5322, 800-778-7879). Confirm which number is canonical and which are department lines. |
| **Coverage** | Meta descriptions say "**nationwide**" (about, careers, contact, business, how-it-works) | The site lists 5 metro areas. An agent asked "does WeLink serve Chicago?" could wrongly say yes. Say "in Phoenix, Las Vegas, Dallas, Los Angeles and Schuylkill Haven" or similar. |
| **Technology** | "Fiber-fast", "Wireless Fiber Internet", "5G", "fixed wireless" | Mixed terms. Pick one clear description (fixed wireless) and explain it once. Agents may otherwise call WeLink a fiber provider. |
| **Pricing** | Home page: 500 Mbps from $70/mo, plus tiers at $80 and $85/mo. LA County: $25, $35, $45/mo. | Prices sit in page text with no structured data. Confirm they're current and say who qualifies for LA County pricing. |
| **Speeds** | 500 Mbps, 1 Gig, 2 Gig/Gbps | Same as pricing. Confirm and mark up with `Offer`. |
| **Washington DC** | Article about free gigabit for DC residents; site links to `/washington-dc` | The page 404s. Is DC still served? |
| **ACP** | Terms page still live | The program ended in 2024. Archive it or add a note. |

The staging clone copied these facts as-is, so fixes need to go into the content audit before the copy is approved.

---

## 6. Tracking and HubSpot

**Installed** (on page, or via GTM container `GTM-PS3LL28`):
- Google Analytics 4: **two** properties (`G-6VPP38RC3S`, `G-2NZKWM8XVT`). Confirm whether both are intentional.
- Universal Analytics `UA-147073166-1`: dead since July 2024. Remove the tag.
- Google Ads conversion `AW-340614149`
- Microsoft (Bing) UET
- Meta Pixel `207152496856994`, hard-coded on every page as well as in GTM
- Cloudflare Turnstile and reCAPTCHA on forms

**HubSpot: not present.** No tracking code (`js.hs-scripts.com`), no HubSpot forms, nothing in GTM.

**Forms** are native Webflow forms: "Talk to our sales team" (contact), "Network home", "Sign Up Business Form", "Sign Up Updates Form" (LA County). These submit to Webflow, not a CRM, unless there's an integration (Zapier, Make, or a webhook) that isn't visible from the outside. **Ask the client where form submissions go today.**

**For HubSpot setup:**
1. Add the HubSpot tracking code site-wide (Webflow custom code or GTM).
2. Either replace the Webflow forms with HubSpot embedded forms, or use HubSpot's non-HubSpot-forms capture or the official Webflow integration to send Webflow submissions to HubSpot.
3. Map the form fields to HubSpot properties, and segment by form (sales, network home, business, LA County updates).
4. Check cookie consent. The site has a cookie banner ("I Accept"); its "Privacy Policy" link points to `/network-management-policy` instead of `/privacy`. Check whether tags actually wait for consent.

---

## 7. Accessibility and semantic HTML (affects agents too)

- 86% of images have no alt text. Agents using vision or the accessibility tree lose this context.
- 4 pages have no H1 (E-SIGN, network management policy, two agreements).
- The streaming pages put their content in a third-party iframe, so agents see an empty shell.
- `lang="en"` is set correctly.

---

## 8. Recommended priority order

**P0: quick wins, high impact**
1. Make `/faqs` public, and add `FAQPage` schema.
2. Add site-wide `Organization` and `WebSite` JSON-LD.
3. Write robots.txt with explicit AI crawler rules and disallow utility pages. Check Cloudflare bot settings.
4. Publish llms.txt (Webflow: Site settings > SEO > LLMs.txt).
5. Fix the "nationwide" claims and pick one canonical support phone number.
6. Delete or noindex `/untitled`, `/search` and `/campaign-landing`.

**P1: structure and data**
7. JSON-LD per template (city, articles, business, plans).
8. Canonical tags on all pages (Webflow: Site settings → SEO → global canonical URL).
9. 301 redirects for every old WordPress and 404 URL in section 2.
10. Meta descriptions for the 35 pages that lack them, and unique descriptions for articles.
11. Default `og:image` site-wide, plus per-page images for key pages.

**P2: content and housekeeping**
12. Legal hub; noindex old agreement versions; fix the ACP title.
13. Make the city pages distinct (local details, coverage map, local FAQs) or consolidate them.
14. Article cleanup: cut or noindex off-topic and dated posts; add Article schema bound to the CMS author and date fields.
15. Alt text on all meaningful images.
16. HubSpot install and form routing (after the client confirms the current setup).
17. Remove the dead UA tag; decide which GA4 property to keep.

---

## Open questions for the client

1. Where do Webflow form submissions go today?
2. Which phone number is the canonical support line?
3. Which markets are live? Is DC still served? Should Dallas and Schuylkill Haven stay?
4. Are the current prices and speeds on the home page and LA County page correct?
5. Why is `/faqs` password-protected, and can it be made public?
6. Which legal agreements are current, and which can be archived?
7. Is there an existing HubSpot portal, and which plan is it on?
8. Who has access to Cloudflare, so the bot settings and a possible llms.txt Worker can be checked?
