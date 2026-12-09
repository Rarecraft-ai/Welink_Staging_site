// Brand layer: applies the WeLink brand kit "Clean line" (Rarecraft, 8 Dec 2026; files in
// src/assets/kit/, guidelines in docs/brand-kit/) to every snapshot page at build time.
// src/pages stays an untouched copy of welink.com, so the before/after is one switch away:
//
//   node build/build.mjs              review site in the Clean line brand
//   BRAND=off node build/build.mjs    plain copy of the live site
//
// The look (Albert Sans, colors, buttons, gradient rails, footer) lives in src/assets/brand.css
// on top of the kit's tokens (src/assets/kit/welink-tokens.css). This file does what CSS can't:
// the voice (wording, sentence case, "Check your address"), logos, drawings instead of stock
// photos, the hero address field, the proof strip and the plan cards.
// Anything that still needs WeLink's sign-off carries data-confirm="..." (search for it).

import fs from "node:fs";
import path from "node:path";

const SIGNUP ="https://signup.welink.com/";
const CTA = "Check your address";
const LABELS = "#broadband-labels"; // TODO: FCC broadband label URL from WeLink
const KIT = "/assets/kit";

// Pages whose wording we leave alone: legal agreements and policies.
export const isLegal = (p) =>
  /agreement|terms|privacy|policy|disclosure|e-sign|untitled|service-agreement/.test(p);

// ---------- 1. voice: words to use and words to retire (brand kit, "Voice") ----------

// "Fixed wireless, not cable"; never fiber / wireless fiber / fiber-fast / nationwide / speed
// multipliers for WeLink; no "real". Generic mentions of fiber as a technology in articles stay.
const PHRASES = [
  // footer tagline, on every page: "Say 'fixed wireless, not cable' on every page"
  [/>Fiber-fast Wireless Internet</g, ">Fixed wireless, not cable.<"],
  // home hero: the kit's headline and hero subline
  [/>Fiber-fast internet\. Wallet-friendly prices\.</g, ">It's not cable.<"],
  [/>Get lightning-fast speeds today!</g, ">Fixed wireless internet for homes and businesses in LA, Las Vegas and Phoenix. Upload as fast as you download.<"],
  // home sections
  [/>Simple plans to fit your high-speed lifestyle\.</g, ">Simple plans. Upload as fast as you download.<"],
  [/>Refer Friends\. Earn \$100\.</g, ">Refer a neighbor<"],
  [/What makes WeLink wireless fiber internet different\?/g, "What makes WeLink different? It's not cable."],
  // how it works
  [/Wireless Fiber Internet \(without the fiber\)/g, "Fixed wireless internet, not cable"],
  [/>Wireless Fiber Internet</g, ">Fixed wireless internet<"],
  [/\(without the fiber\)/g, "(it's not cable)"],
  [/digital divide,one/g, "digital divide, one"],
  [/Transforming fiber to Wireless Fiber/g, "A small antenna on your roof. That's it."],
  [/beam wireless signals at fiber like speeds/g, "beam fast wireless signals"],
  // about
  [/revolutionizing the fiber optic internet landscape/g, "changing how people get online"],
  [/WeLink \| Nationwide High-Speed Wireless Internet( Service)?/g, "WeLink | Fixed wireless internet, not cable"],
  [/Wireless fiber\. So hot right now\./g, "Fixed wireless. It's not cable."],
  [/Nationwide High-Speed Wireless Internet/g, "Fixed wireless internet, not cable"],
  [/\bnationwide\b/g, "in Las Vegas, Phoenix and Los Angeles"],
  // coverage: Las Vegas (with Henderson), Phoenix and Los Angeles only
  [/Henderson Nevada, as well as Phoenix and Tucson and select areas in Arizona/g,
    "Henderson, Nevada, Phoenix, Arizona, and East LA, Boyle Heights and South LA in Los Angeles"],
  // speed multipliers
  [/\b(?:up to )?(?:8|10)x faster than (?:most|the average|other|cable)[^.<]*/gi, "Upload as fast as you download"],
  [/up to 10x faster to build than/g, "much faster to build than"],
  [/up to 10x faster than the time it takes to build/g, "much faster than it takes to build"],
  // "wireless fiber" in all its spellings -> "fixed wireless"
  [/WeLink(’|')s Wireless Fiber internet/g, "WeLink$1s fixed wireless internet"],
  [/WeLink wireless fiber internet/g, "WeLink fixed wireless internet"],
  [/\bour Wireless Fiber is available/g, "our fixed wireless internet is available"],
  [/\b(?:revolutionary )?wireless[- ]fiber (technology|network|networks|internet)/gi, (m, n) => `fixed wireless ${n.toLowerCase()}`],
  [/“wireless-fiber” internet/g, "fixed wireless internet"],
  [/>Wireless [Ff]iber</g, ">Fixed wireless<"],
  [/\bWireless Fiber\b/g, "fixed wireless"],
  [/\bwireless fiber\b/g, "fixed wireless"],
  // "fiber-fast" and friends -> plain "fast"
  [/\bfiber-fast and flexible/g, "fast and flexible"],
  [/\bFiber-fast\b/g, "Fast"],
  [/\bfiber-fast\b/g, "fast"],
  [/\bfiber fast, reliable/g, "fast, reliable"],
  [/a fiber-like experience/g, "a fast, reliable experience"],
  [/fiber-speed broadband/g, "fast broadband"],
  // no "real"
  [/Real people say real nice things about WeLink/g, "Neighbors say nice things about WeLink"],
  [/Get help from real people in your community/g, "Get help from people in your community"],
  [/Yes, this offer is for real/g, "Yes, this offer is genuine"],
  // never "not serviceable"
  [/not serviceable/gi, "not covered yet"],
  // sentence case where the automatic pass can't tell (two-letter words)
  [/>Sign In</g, ">Sign in<"],
  [/>Streaming Services(:?)</g, ">Streaming services$1<"],
  [/>I Accept</g, ">I accept<"],
  // a sentence that now starts with "fixed wireless"
  [/>(\s*)fixed wireless/g, ">$1Fixed wireless"],
  // "WeLink" is one word, capital W and L
  [/>([^<]*?)\bWelink\b/g, (m, pre) => `>${pre}WeLink`],
];

// on legal pages only these run (they touch the shared nav and footer, not the legal text)
const NAV_PHRASES = new Set(PHRASES.filter(([re]) => /Fiber-fast Wireless Internet|Sign In|Streaming Services|I Accept/.test(re.source)).map(([re]) => re));

// ---------- 2. sentence case everywhere, buttons included ----------

const KEEP = [
  "WeLink", "LA County", "Los Angeles County", "Los Angeles", "Las Vegas", "Phoenix", "Dallas", "Texas",
  "Schuylkill Haven", "Pennsylvania", "Arizona", "Nevada", "California", "Utah", "Lehi", "Henderson",
  "Washington", "East LA", "South LA", "Boyle Heights", "Koreatown", "Gig", "Gbps", "Mbps", "Wi-Fi", "WiFi", "Netflix", "Spotify", "Google", "Amazon", "Apple",
  "Roku", "Hulu", "YouTube", "Biden", "COVID-19", "Network Homes", "Network Home", "MyBundle", "Aprende Más",
  "Kadin", "Cory", "Crystal", "Stefan", "Julius", "Joshua", "English", "Spanish", "Español", "I",
  "January", "February", "March", "April", "May", "June", "July", "August", "September", "October",
  "November", "December", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday",
  "WeLink Communications", "Communications", "LLC", "Inc", "Ooma", "WeLink Business Care",
];
const ACRONYM = /^(?:[A-Z0-9]{1,4}|[A-Z0-9]+-[A-Z0-9]+)[.,:;!?)]*$/; // LA, FCC, 5G, DIY, IOT, PDF, TV ...
const LOWER_OK = new Set(["a", "an", "and", "as", "at", "by", "for", "from", "in", "of", "on", "or", "the", "to", "vs", "with", "your", "you", "is", "it"]);

function restore(s) {
  for (const k of KEEP) s = s.replace(new RegExp(`(^|[^\\w])${k.replace(/[-.]/g, "\\$&")}(?=$|[^\\w])`, "gi"), (m, pre) => pre + k);
  return s;
}

export function sentenceCase(text) {
  const letters = text.replace(/[^A-Za-z]/g, "");
  if (letters.length < 3) return text;
  const words = text.trim().split(/\s+/);
  const allCaps = letters === letters.toUpperCase();
  if (allCaps) {
    if (words.length === 1 && ACRONYM.test(words[0]) && !/^(FAST|FREE|NEW|UP|HOME|PLAN|PLANS)$/.test(words[0])) return text;
    const lowered = text.toLowerCase().replace(/[a-z]/, (c) => c.toUpperCase());
    return restore(lowered);
  }
  // Title Case: two or more "real" words and all of them capitalized
  const big = words.filter((w) => /^[A-Za-z][a-z’'-]+/.test(w) && !LOWER_OK.has(w.toLowerCase()));
  if (big.length < 2 || !big.every((w) => /^[A-Z]/.test(w))) return text;
  let first = !/^\s*\d/.test(text); // "7 Browser Extensions" -> "7 browser extensions"
  const out = text.replace(/[A-Za-z][\w’'-]*/g, (w) => {
    if (first) { first = false; return w.replace(/-([A-Z])(?=[a-z])/g, (m, c) => "-" + c.toLowerCase()); }
    if (ACRONYM.test(w) || /[a-z][A-Z]/.test(w)) return w; // FAQ, 5G, WeLink, MyBundle
    return w.toLowerCase();
  });
  return restore(out);
}

// Apply sentence case to the text inside headings, links, buttons, badges and labels.
function sentenceCaseHtml(html) {
  const body = html.indexOf("<body");
  const head = html.slice(0, body);
  let rest = html.slice(body);
  rest = rest.replace(
    /<(h[1-6]|a|button|label)\b([^>]*)>([\s\S]*?)<\/\1>/g,
    (all, tag, attrs, inner) => {
      if (/<(script|style|svg)\b/.test(inner) && tag !== "a") return all;
      const fixed = inner.replace(/(^|>)([^<>]+)(?=<|$)/g, (m, gt, t) => gt + (/\S/.test(t) ? sentenceCase(t) : t));
      return `<${tag}${attrs}>${fixed}</${tag}>`;
    }
  );
  // small titles and labels that aren't headings ("Better Experience", "Coverage Areas")
  rest = rest.replace(
    /<(div|p|span)\b([^>]*class="[^"]*(?:label|title|subtitle|tagline|badge|heading)[^"]*"[^>]*)>([^<]+)<\/\1>/g,
    (all, tag, attrs, t) => `<${tag}${attrs}>${sentenceCase(t)}</${tag}>`
  );
  // short all-caps labels outside links: badges ("FAST"), "UP TO", eyebrow text
  rest = rest.replace(/>([A-Z][A-Z0-9 &’'!-]{2,40})</g, (m, t) => (t.replace(/[^A-Z]/g, "").length >= 3 ? `>${sentenceCase(t)}<` : m));
  return head + rest;
}

// ---------- 3. buttons: one main action, "Check your address" ----------

const CTA_TEXTS = /^(Get WeLink|Check Availability|Check availability|Switch to WeLink|Sign Up Now|Sign up now|Is WeLink in my area\?|Switch to 1 Gig internet|Get started|Get Started)$/;

function buttons(html) {
  return html.replace(/<a\b([^>]*)>([\s\S]*?)<\/a>/g, (all, attrs, inner) => {
    const text = inner.replace(/<[^>]+>/g, "").replace(/\s+/g, " ").trim();
    if (!CTA_TEXTS.test(text)) return all;
    let a = attrs.replace(/\shref="[^"]*"/, ` href="${SIGNUP}"`);
    a = /\sclass="/.test(a) ? a.replace(/\sclass="/, ' class="wl-cta ') : a + ' class="wl-cta"';
    const i = inner.replace(/(^|>)(\s*)([^<>]*?\S)(\s*)(?=<|$)/g, (m, gt, s1, t, s2) => (t === text ? gt + s1 + CTA + s2 : m));
    return `<a${a}>${i}</a>`;
  });
}

// ---------- 4. hero address field: pill input with the button inside ----------

const ADDRESS = `<div class="wl-address"><input type="text" placeholder="Enter your street address" aria-label="Street address" autocomplete="street-address"><a class="wl-btn" href="${SIGNUP}">${CTA}</a></div>
<p class="wl-microcopy">Love it in 30 days or get your money back · <a href="${LABELS}" data-confirm="FCC broadband label URL">Broadband labels</a></p>`;

const fillAddress = (html) =>
  html.replace(/<div class="gPlaceAutocompleteContainer"><\/div>/g, `<div class="gPlaceAutocompleteContainer">${ADDRESS}</div>`);

// ---------- 5. home: proof strip under the hero, and plan cards ----------

const icon = (name, size = 48) =>
  `<img src="${KIT}/icons/welink-icon-${name}.svg" width="${size}" height="${size}" alt="" loading="lazy">`;

const PROOF = `<section class="wl-proof" aria-label="What every home plan includes"><div class="wl-proof-inner">
<div class="wl-proof-item">${icon("calendar-check")}<p>Love it in 30 days or your money back</p></div>
<div class="wl-proof-item">${icon("price-lock")}<p>Price locked for 24 months</p></div>
<div class="wl-proof-item">${icon("wrench")}<p>Free installation</p></div>
<div class="wl-proof-item">${icon("no-data-caps")}<p>No data caps</p></div>
</div></section>`;

const proofStrip = (html) => html.replace(/(<section[^>]*class="sec_home-lifestyle)/, `${PROOF}$1`);

// Fact Sheet: $70 / $80 / $85 on a 2-year agreement, $75 / $85 / $95 month to month.
const MONTHLY = { 70: 75, 80: 85, 85: 95 };
const TERMS = `<ul class="wl-terms">
<li>Free installation</li><li>Price locked for 24 months</li><li>Unlimited data, no caps</li><li>30 days to love it, or your money back</li></ul>
<a class="wl-label-link" href="${LABELS}" data-confirm="FCC label URL; label prices must match the card">Broadband facts label</a>`;

function priceCards(html) {
  let n = 0;
  html = html.replace(
    /<p class="heading-style-h4-24-18 text-weight-semibold">for as low as <span class="heading-style-32-24">\$(\d+)<\/span>\/mo<\/p>/g,
    (m, price) => {
      n++;
      const mtm = MONTHLY[price];
      return `<p class="wl-price"><span class="wl-price-num">$${price}</span>/mo</p>` +
        `<p class="wl-price-term">on a 2-year agreement${mtm ? `, or $${mtm}/mo month to month` : ""}</p>` + TERMS;
    }
  );
  if (n === 3) {
    // the recommended plan (1 Gig) gets the gradient rail and the coral label
    let i = 0;
    html = html.replace(/<div class="h_lifestyle-card">/g, (m) =>
      ++i === 2 ? `<div class="h_lifestyle-card wl-pick"><p class="wl-pick-label">Our pick for working from home</p>` : m
    );
  }
  return html;
}

// ---------- 6. images: stock photos -> Clean line drawings; WeLink logos ----------

const CDN = "https://cdn.prod.website-files.com/68767b50c9782c37ad9c3b2c/";
const HERO = ["welink-hero-clean-line", "Houses on a hill joined by a coral signal line to a WeLink tower, with a palm and a pale city skyline"];
const HOUSE_TV = ["welink-illo-house-tv", "Line drawing of a home with a person on its screen and a WeLink antenna on the roof"];
const TOWER = ["welink-illo-tower", "Line drawing of a WeLink tower sending signal"];
const ILLO = {
  "6879f166201da070e94e6278_bg%20image.avif": HERO,
  "6889a0155ebbbc0cdb628611_You%20refer.png": ["welink-illo-house-small", "Line drawing of a neighbor's home with a WeLink antenna"],
  "6878a6cb447815393a148a07_Wireless%20image.avif": HOUSE_TV,
  "6889da01f4cef27106f03bce_Mob%20Image.avif": HOUSE_TV,
  "6889dbc32dabf5371b5595ef_Mob%20Image.avif": HOUSE_TV,
  "689b611e1dafb74e56b760e7_Welink%20Business.avif": HERO,
  "689c60fd00b155ede1b9087f_Getting%20Started%20Image.avif": TOWER,
  "698285e9746314dcca70eb19_welink_lacounty_how-to_01.png": HOUSE_TV,
  "698287dc4164cc79d4465a2c_welink_lacounty_partnership_01.png": HERO,
  "6891b8038d9aa1189228b940_Network%20Hero%20Image.avif": HERO,
  "689d40caf4355d15a44c4619_Full%20Image-min.jpg": HOUSE_TV,
  "689d5c3408f4bac35610c987_Loyalty-img.webp": HOUSE_TV,
  "698295006ae95814e92483d1_about_work-magic_02.png": TOWER,
  // how it works: no fiber cables in drawings; 3D renders -> Clean line parts
  "68834e019e198c1ed97f6ae2_High%20Speed.avif": TOWER,
  "68a7f693d29668f7f9f13a3c_Wireless%20Image.avif": ["welink-illo-house", "Line drawing of a home with a small WeLink antenna on the roof"],
  "687f36083b323254852edc63_Coverage%20Area%20Wifi.avif": HERO,
};

function images(html) {
  html = html.replace(/<img\b[^>]*>/g, (tag) => {
    const src = (tag.match(/\ssrc="([^"]+)"/) || [])[1] || "";
    const key = src.startsWith(CDN) ? src.slice(CDN.length) : null;
    if (!key || !ILLO[key]) return tag;
    const [file, alt] = ILLO[key];
    return tag
      .replace(/\s(srcset|sizes)="[^"]*"/g, "")
      .replace(/\ssrc="[^"]*"/, ` src="${KIT}/illo/${file}.svg"`)
      .replace(/\salt="[^"]*"/, "")
      .replace(/<img/, `<img alt="${alt}" data-illo="${file}"`);
  });
  // Logos: primary (gradient W, black wordmark) on light; reverse (white wordmark) in the Midnight footer
  html = html
    .replace(/src="\/assets\/brand\/logo\.svg"/g, `src="${KIT}/logo/welink-logo-primary.svg"`)
    .replace(/src="\/assets\/brand\/logo-white\.svg"/g, `src="${KIT}/logo/welink-logo-reverse.svg"`);
  // Favicon: the mark; home-screen icon: the app icon
  html = html
    .replace(/<link href="[^"]*welink-favicon\.png" rel="shortcut icon" type="image\/x-icon"\/>/,
      `<link href="${KIT}/logo/welink-mark-gradient.svg" rel="icon" type="image/svg+xml"/>`)
    .replace(/<link href="[^"]*web-clip\.png" rel="apple-touch-icon"\/>/,
      `<link href="${KIT}/logo/welink-app-icon-gradient.png" rel="apple-touch-icon"/>`);
  return html;
}

// ---------- 7. accessibility ----------

function a11y(html) {
  // logos get a name
  html = html.replace(/<img([^>]*src="\/assets\/kit\/logo\/welink-logo-[a-z]+\.svg"[^>]*?)\salt=""/g, '<img$1 alt="WeLink"');
  // one H1 per page: promote the first H2 when a page has none
  if (!/<h1\b/.test(html)) html = html.replace(/<h2\b([^>]*)>([\s\S]*?)<\/h2>/, "<h1$1>$2</h1>");
  return html;
}

// ---------- head: Albert Sans and the kit's tokens ----------

export const BRAND_HEAD = [
  `<link rel="preconnect" href="https://fonts.googleapis.com">`,
  `<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>`,
  `<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Albert+Sans:wght@400;500;600;700;900&display=swap">`,
  `<link rel="stylesheet" href="${KIT}/welink-tokens.vars.css">`,
].join("\n");

// The kit's tokens file also has starter styles (bare h1, a, body rules) for a new build. On the
// Webflow snapshot they override white hero text, so the site loads only its :root variables.
export function writeTokenVars(outDir, srcDir) {
  const css = fs.readFileSync(path.join(srcDir, "assets/kit/welink-tokens.css"), "utf8");
  const vars = css.match(/:root\s*\{[\s\S]*?\n\}/)[0];
  fs.writeFileSync(path.join(outDir, "assets/kit/welink-tokens.vars.css"),
    "/* :root variables from welink-tokens.css (brand kit Clean line), written by build/brand.mjs */\n" + vars + "\n");
}

// ---------- apply ----------

export function applyBrand(html, urlPath) {
  const legal = isLegal(urlPath);
  // wording rules on marketing pages; legal pages only get the shared nav and footer fixes
  for (const [re, to] of PHRASES) if (!legal || NAV_PHRASES.has(re)) html = html.replace(re, to);
  // nav and footer: only the markets WeLink serves (the others now 301 to /where-we-serve)
  html = html.replace(/<a href="\/(?:dallas-texas|schuylkill-haven-pennsylvania|washington-dc|tucson-arizona)"[^>]*>[^<]*<\/a>/g, "");
  html = buttons(html);
  html = fillAddress(html);
  if (urlPath === "/") html = proofStrip(priceCards(html));
  html = images(html);
  html = sentenceCaseHtml(html); // sentence case is site-wide, legal pages included
  html = a11y(html);
  html = html.replace(/<html\b/, '<html data-brand="clean-line"');
  return html;
}
