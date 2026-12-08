// Brand layer: applies "WeLink brand guide, Draft 1 (7 Dec 2026)", tab 1 (core brand and website),
// to every snapshot page at build time. src/pages stays an untouched copy of welink.com, so the
// before/after is always one switch away:
//
//   node build/build.mjs              branded review site
//   BRAND=off node build/build.mjs    plain copy of the live site
//
// The look (colors, type, buttons, gradient rails) lives in src/assets/brand.css.
// This file does what CSS can't: wording, buttons, price-card terms, images, sentence case.
// Anything that still needs WeLink's sign-off carries data-confirm="..." (search for it).

const SIGNUP = "https://signup.welink.com/";
const CTA = "Check your address";
const LABELS = "#broadband-labels"; // TODO: FCC broadband label URL from WeLink

// Pages whose wording we leave alone: legal agreements and policies.
export const isLegal = (p) =>
  /agreement|terms|privacy|policy|disclosure|e-sign|untitled|service-agreement/.test(p);

// ---------- 1. wording ----------

// "fixed wireless, not cable"; never "fiber" / "wireless fiber" / "nationwide" for WeLink;
// no "real". Generic mentions of fiber as a technology (in articles) are left as they are.
const PHRASES = [
  // footer tagline, on every page
  [/>Fiber-fast Wireless Internet</g, ">Fixed wireless, not cable.<"],
  // home hero
  [/>Fiber-fast internet\. Wallet-friendly prices\.</g, ">It's not cable.<"],
  [/>Get lightning-fast speeds today!</g, ">Fixed wireless internet for homes and businesses in LA, Las Vegas and Phoenix. Upload as fast as you download, with no data caps.<"],
  // how it works
  [/Wireless Fiber Internet \(without the fiber\)/g, "Fixed wireless internet, not cable"],
  [/>Wireless Fiber Internet</g, ">Fixed wireless internet<"],
  [/\(without the fiber\)/g, "(it's not cable)"],
  [/digital divide,one/g, "digital divide, one"],
  [/Transforming fiber to Wireless Fiber/g, "Turning fiber into fixed wireless"],
  [/beam wireless signals at fiber like speeds/g, "beam fast wireless signals"],
  // about
  [/revolutionizing the fiber optic internet landscape/g, "changing how people get online"],
  [/WeLink \| Nationwide High-Speed Wireless Internet( Service)?/g, "WeLink | Fixed wireless internet, not cable"],
  [/Wireless fiber\. So hot right now\./g, "Fixed wireless. So hot right now."],
  [/Nationwide High-Speed Wireless Internet/g, "Fixed wireless internet, not cable"],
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

// ---------- 2. sentence case ----------

const KEEP = [
  "WeLink", "LA County", "Los Angeles County", "Los Angeles", "Las Vegas", "Phoenix", "Dallas", "Texas",
  "Schuylkill Haven", "Pennsylvania", "Arizona", "Nevada", "California", "Utah", "Lehi", "Henderson",
  "Washington", "East LA", "South LA", "Boyle Heights", "Koreatown", "Gig", "Gbps", "Mbps", "Wi-Fi", "WiFi", "Netflix", "Spotify", "Google", "Amazon", "Apple",
  "Roku", "Hulu", "YouTube", "Biden", "COVID-19", "Network Homes", "Network Home", "MyBundle", "Aprende Más",
  "Kadin", "Cory", "Crystal", "Stefan", "Julius", "Joshua", "English", "Spanish", "Español", "I",
  "January", "February", "March", "April", "May", "June", "July", "August", "September", "October",
  "November", "December", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday",
  "WeLink Communications", "Communications", "LLC", "Inc",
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

// ---------- 3. buttons ----------

const CTA_TEXTS = /^(Get WeLink|Check Availability|Check availability|Switch to WeLink|Sign Up Now|Sign up now|Is WeLink in my area\?|Switch to 1 Gig internet)$/;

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

// ---------- 4. hero address check ----------

const ADDRESS = `<div class="wl-address"><input type="text" placeholder="Enter your street address" aria-label="Street address" autocomplete="street-address"><a class="wl-btn" href="${SIGNUP}">${CTA}</a></div>
<p class="wl-microcopy">Fixed wireless, not cable · <a href="${LABELS}" data-confirm="FCC broadband label URL">Broadband labels</a></p>`;

const fillAddress = (html) =>
  html.replace(/<div class="gPlaceAutocompleteContainer"><\/div>/g, `<div class="gPlaceAutocompleteContainer">${ADDRESS}</div>`);

// ---------- 5. home price cards ----------

const TERMS = `<ul class="wl-terms" data-confirm="Dennis to confirm: free installation, 24-month price lock, 2-year term, 30-day money back">
<li>Free installation</li><li>Price locked 24 months</li><li>2-year term</li><li>30 days to love it, or money back</li></ul>
<a class="wl-label-link" href="${LABELS}" data-confirm="FCC label URL; label prices ($75/$85/$95) must match the card">Broadband facts label</a>`;

function priceCards(html) {
  let n = 0;
  html = html.replace(/(<p class="heading-style-h4-24-18 text-weight-semibold">for as low as <span class="heading-style-32-24">\$\d+<\/span>\/mo<\/p>)/g, (m) => {
    n++;
    return m + TERMS;
  });
  if (n === 3) {
    // highlight the middle plan (1 Gig), as in the wireframe
    let i = 0;
    html = html.replace(/<div class="h_lifestyle-card">/g, (m) =>
      ++i === 2 ? `<div class="h_lifestyle-card wl-pick"><p class="wl-pick-label">Our pick for working from home</p>` : m
    );
  }
  return html;
}

// ---------- 6. images: stock photos of posed people -> WeLink illustration styles ----------

const CDN = "https://cdn.prod.website-files.com/68767b50c9782c37ad9c3b2c/";
const ILLO = {
  "6879f166201da070e94e6278_bg%20image.avif": ["street", "Neighbors on an LA street, rooftop antennas linking their homes"],
  "6889a0155ebbbc0cdb628611_You%20refer.png": ["street", "Homes on one street linked by WeLink signal"],
  "6878a6cb447815393a148a07_Wireless%20image.avif": ["home", "A family streaming, gaming and on a video call at home"],
  "6889da01f4cef27106f03bce_Mob%20Image.avif": ["home", "A family streaming, gaming and on a video call at home"],
  "6889dbc32dabf5371b5595ef_Mob%20Image.avif": ["home", "A family streaming, gaming and on a video call at home"],
  "689b611e1dafb74e56b760e7_Welink%20Business.avif": ["street", "A street of homes and shops linked by WeLink signal"],
  "689c60fd00b155ede1b9087f_Getting%20Started%20Image.avif": ["line-homes", "Line drawing of homes linked to a WeLink tower"],
  "698285e9746314dcca70eb19_welink_lacounty_how-to_01.png": ["home", "A family streaming, gaming and on a video call at home"],
  "698287dc4164cc79d4465a2c_welink_lacounty_partnership_01.png": ["la-night", "An LA home at night with a rooftop antenna and the downtown skyline"],
  "6891b8038d9aa1189228b940_Network%20Hero%20Image.avif": ["street", "Neighbors on an LA street, rooftop antennas linking their homes"],
  "689d40caf4355d15a44c4619_Full%20Image-min.jpg": ["home", "A family streaming, gaming and on a video call at home"],
  "689d5c3408f4bac35610c987_Loyalty-img.webp": ["gamer-keyline", "A WeLink customer gaming in a headset, as a poster"],
  "698295006ae95814e92483d1_about_work-magic_02.png": ["line-homes", "Line drawing of homes linked to a WeLink tower"],
};

function images(html) {
  return html.replace(/<img\b[^>]*>/g, (tag) => {
    const src = (tag.match(/\ssrc="([^"]+)"/) || [])[1] || "";
    const key = src.startsWith(CDN) ? src.slice(CDN.length) : null;
    if (!key || !ILLO[key]) return tag;
    const [file, alt] = ILLO[key];
    return tag
      .replace(/\s(srcset|sizes)="[^"]*"/g, "")
      .replace(/\ssrc="[^"]*"/, ` src="/assets/illustrations/${file}.jpg"`)
      .replace(/\salt="[^"]*"/, "")
      .replace(/<img/, `<img alt="${alt}" data-illo="${file}"`);
  });
}

// ---------- 7. accessibility ----------

function a11y(html) {
  // logos get a name
  html = html.replace(/<img([^>]*src="\/assets\/brand\/logo(?:-white)?\.svg"[^>]*?)\salt=""/g, '<img$1 alt="WeLink"');
  // one H1 per page: promote the first H2 when a page has none
  if (!/<h1\b/.test(html)) html = html.replace(/<h2\b([^>]*)>([\s\S]*?)<\/h2>/, "<h1$1>$2</h1>");
  return html;
}

// ---------- apply ----------

export function applyBrand(html, urlPath) {
  const legal = isLegal(urlPath);
  // wording rules on marketing pages; legal pages only get the shared nav and footer fixes
  for (const [re, to] of PHRASES) if (!legal || NAV_PHRASES.has(re)) html = html.replace(re, to);
  html = buttons(html);
  html = fillAddress(html);
  if (urlPath === "/") html = priceCards(html);
  html = images(html);
  html = sentenceCaseHtml(html); // sentence case is site-wide, legal pages included
  html = a11y(html);
  html = html.replace(/<html\b/, '<html data-brand="draft-1"');
  return html;
}
