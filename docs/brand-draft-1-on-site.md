# Brand guide Draft 1 on the review site

What "WeLink brand guide, Draft 1 (7 Dec 2026)", tab 1 (core brand and website), changed on the
review site. Everything is applied at build time, so `src/pages/` stays an exact copy of
welink.com and the before/after is one switch:

```
node build/build.mjs              # branded
BRAND=off node build/build.mjs    # plain copy of the live site
```

- Look: [`src/assets/brand.css`](../src/assets/brand.css)
- Wording, buttons, price cards, images, sentence case: [`build/brand.mjs`](../build/brand.mjs)
- Illustrations: [`src/assets/illustrations/`](../src/assets/illustrations/), cut from the images in the guide PDF

## What changed, on every page

| Guide says | On the site |
| --- | --- |
| White pages, navy text | Text colors from the guide (ink `#14284B`, body `#3A4862`, muted `#66728C`, links `#3E6CC4`). Faded grey copy raised to the muted color. Gradient text made solid. |
| Gradient as light, not a background | Thin gradient rail under the nav, on the hero horizon and on top of panels. Blue-to-coral backgrounds (banners, how it works, contact, legal headers, testimonials) became the tint `#F6F8FD`. |
| Sentence case, no all caps | Headings, nav, buttons, labels and badges converted. Place names, months and product names protected. |
| Main button: "Check your address", navy pill, to signup.welink.com | Every "Get WeLink", "Check Availability", "Switch to WeLink", "Sign Up Now" and similar. 44 px tall. |
| "Fixed wireless, not cable" on every page | Footer tagline on every page, plus under each address box. |
| Never "fiber" / "wireless fiber" / "nationwide" for WeLink | Rewritten on marketing pages and the about page title. Articles that discuss fiber as a technology are left alone. |
| No "real" | Three lines rewritten (home testimonials, business, campaign). |
| Scenes and people: WeLink illustration style, no posed stock photos | 13 stock photos replaced: street scene, living room, LA night print, line drawing, keyline gamer. WeLink's own photos (team, installers, testimonials, leadership, cities) kept. |
| Accessibility | Alt text on the new illustrations and logos; pages with no H1 get one (four legal pages); body text 16 px minimum on small screens. |

Home page only: the hero follows the wireframe (white, "It's not cable.", the address check, the
street illustration on the right) and the price cards follow the building-block spec (terms under
the price, broadband label link, 1 Gig highlighted as "Our pick for working from home").

The hero address box is a stand-in: the text field and button link to signup.welink.com and send
nothing. The live site's Google Places autocomplete is not on the review site.

## Waiting on WeLink

Every item below carries `data-confirm` in the built HTML (search the page source for it).

| Item | Who | Status |
| --- | --- | --- |
| Price card terms: free installation, 24-month price lock, 2-year term, 30-day money back | Dennis | Shown, to confirm |
| FCC broadband label URL for each plan | WeLink | Links point to `#broadband-labels` until we have it |
| Label prices ($75 / $85 / $95) must match the cards ($70 / $80 / $85) | WeLink | Mismatch on the live labels |
| Official logo files | WeLink | Using the web SVG |
| One-line description (LA, Las Vegas, Phoenix) used in the home hero | Dennis | Wording from the guide |

## Not done in this pass

- Layout changes beyond the home hero and price cards (two doors, how it works strip, help
  block, plans page, address check result pages from the wireframes).
- Copy rewrites of articles and legal text, "no sentence starts with a number", and the voice
  pass. That's the content workstream.
- Alt text for the other ~900 images on the site.
- LA County program cards ($25 / $35 / $45): different program, so no home-plan terms added.
- The two pages for markets the guide doesn't list (Dallas, Schuylkill Haven) are styled but
  still say what they say live.
