# Brand kit "Clean line" on the review site

The review site now carries the WeLink brand kit "Clean line" (Rarecraft, 8 Dec 2026). The kit's
guidelines, palette and icon sheet are in [docs/brand-kit/](brand-kit/); the logos, icons,
drawings and tokens the site uses are in [src/assets/kit/](../src/assets/kit/).

`src/pages/` is still an untouched copy of welink.com. The brand goes on at build time:

```
node build/build.mjs              Clean line brand
BRAND=off node build/build.mjs    plain copy of the live site, for before/after
```

- [build/brand.mjs](../build/brand.mjs): wording, sentence case, buttons, logos, drawings, the address field, the proof strip, plan cards.
- [src/assets/brand.css](../src/assets/brand.css): the look, built on the kit's tokens.

## What changes

| Kit says | On the site |
|---|---|
| Albert Sans; Black H1, Bold H2, Semibold H3 | Loaded from Google Fonts on every page, replacing Banana Grotesk |
| White page, navy words; Ink #14284B, Body #3A4862 | Headings Ink, body text Body, links Line blue |
| Main button: "Check your address", navy pill, sentence case | Every "Get WeLink", "Check Availability", "Switch to WeLink", "Get started" button, linking to signup.welink.com |
| Address field: pill input, button inside, "Love it in 30 days…" under it | Home and LA County heroes (Google Places box was empty in the snapshot) |
| Gradient as light only | Gradient backgrounds become tint panels with a 4px rail; rail under the nav and on top of the footer |
| Logo: primary on light, reverse in the Midnight footer; mark as favicon | Swapped site-wide from the kit's Logo folder |
| Drawings, not stock photos; no fiber cables | Stock and 3D images swapped for the Clean line hero and parts (13 images; list in `ILLO` in brand.mjs) |
| Proof strip: calendar-check, price-lock, wrench, no-data-caps | Under the home hero |
| Plan cards: price with its term, inclusions, label link, gradient rail and coral "Our pick for working from home" on the recommended plan | Home plan cards: $70/$80/$85 on a 2-year agreement, or $75/$85/$95 month to month |
| Footer: Midnight, reverse logo, white text | Applied |
| Voice: "It's not cable."; "fixed wireless, not cable" on every page; no fiber, wireless fiber, nationwide, speed multipliers, "real", "not serviceable"; sentence case | Home H1 and subline from the kit; footer tagline "Fixed wireless, not cable."; the wording list in `PHRASES`; sentence case on headings, links, buttons and labels |
| Coverage: Las Vegas (with Henderson), Phoenix, Los Angeles | Dallas and Schuylkill Haven links removed from the nav and footer; the FAQ line naming Tucson rewritten |

Legal pages (agreements, terms, policies) keep their wording; only the shared nav and footer change.

## Not changed yet: needs a decision

- **Taxes included.** The kit says home prices include taxes and fees and counts "to confirm" Fact Sheet rows as confirmed. Our facts.json still has home taxes as "Dennis to verify", so the cards and schema don't say it yet.
- **Referral $100.** The home page and referral banner say $100 per friend. The Fact Sheet has referral amounts as TBD and the kit lists referral rewards as still open.
- **Google rating.** The testimonials show a fixed "4.7, based on 1004 reviews". The kit says use the live Google rating, not a fixed count.
- **Testimonial photos.** The kit allows real customers who agreed, never stock people. Several testimonial tiles look like stock photos; WeLink to say which are real customers.
- **Photos kept for now.** The LA County hero (an LA street at sunset, no people) and the 3D renders on How it works steps 2 and 3.
- **Small leftovers from the old look.** Purple step numbers on How it works, the Fast/Faster/Fastest badge icons on plan cards, wide-tracked eyebrow text on some pages.
- **Business plan card** shows no price. The kit lists $139 a month on a 2-year agreement or $149 month to month, plus $99 installation.
- **The kit's own open points** (logo master files, W gradient direction, text colors outside WeLink's palette, tagline test): see the last table in the kit's guidelines.
