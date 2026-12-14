// Imports the WeLink "Clean line" pages designed in Claude Design (Canvas) into the repo.
//
//   node build/import-canvas.mjs "<folder with the 5 Canvas .html exports>"
//
// Each export is a single-file bundle with the pages packed inside (gzip + base64 in a
// manifest). This reads them as data (nothing in them is run), and writes:
//
//   src/canvas/<url>.html        one finished static page per URL, header and footer
//                                filled in, no scripts, ready for build/build.mjs
//   src/assets/canvas/<hash>.*   the drawings and icons the pages use
//
// Re-run it after a Canvas change. build/media.mjs puts the live site's people, quotes and
// videos back on top at build time, so a re-import does not lose them.

import fs from "node:fs";
import path from "node:path";
import zlib from "node:zlib";
import crypto from "node:crypto";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const SRC_DIR = process.argv[2];
if (!SRC_DIR) { console.error('Usage: node build/import-canvas.mjs "<folder with the Canvas .html files>"'); process.exit(1); }
const OUT_PAGES = path.join(ROOT, "src/canvas");
const OUT_ASSETS = path.join(ROOT, "src/assets/canvas");

// Canvas page title (before " | WeLink") -> URL on the site. Links inside the Canvas pages
// already use these paths.
const ROUTES = {
  "Fixed Wireless Internet in Las Vegas, Phoenix, LA": "/",
  "Internet Plans and Prices in Las Vegas, Phoenix, LA": "/plans",
  "Business Internet in Las Vegas, Phoenix, LA": "/welink-business",
  "Fixed Wireless Internet for Apartment Buildings": "/apartments",
  "How to Order Home Internet: Steps to Get Connected": "/how-to-order",
  "Where WeLink Serves: Las Vegas, Phoenix, Los Angeles": "/where-we-serve",
  "Home Internet in Las Vegas and Henderson, NV": "/las-vegas",
  "Home Internet in Phoenix, AZ: Plans and Prices": "/phoenix",
  "Home Internet in Los Angeles": "/los-angeles-california",
  "Low-Cost Internet for East LA, Boyle Heights and South LA": "/lacounty",
  "Prices, Installation, Coverage and Support FAQs": "/faqs",
  "Contact Customer Service: (844) 285-9434": "/contact-us",
  "How Fixed Wireless Internet Works": "/how-it-works",
  "About WeLink | Fixed Wireless Internet": "/about-us",
  "Careers at WeLink": "/careers",
  "WeLink Media Kit": "/media-kit",
  "Become a WeLink Network Home": "/network-homes",
  "WeLink Blog": "/blog",
  "What Is Mesh WiFi and How Does It Work? | WeLink": "/articles/what-is-mesh-wifi-and-how-does-it-work",
  "Terms of Use | WeLink": "/terms-of-use",
};
const routeFor = (title) => ROUTES[title] || ROUTES[title.replace(/ \| WeLink$/, "")];

const EXT = { "image/svg+xml": "svg", "image/png": "png", "image/jpeg": "jpg", "image/webp": "webp", "image/avif": "avif", "image/gif": "gif" };

// The header and footer logos and the phone icon are referenced as /_blob/<hash> in the
// shared parts; the files themselves ship in the "Shared parts" export.
const grab = (html, type) => {
  const m = html.match(new RegExp('<script[^>]*type="__bundler/' + type + '"[^>]*>([\\s\\S]*?)<\\/script>'));
  return m ? JSON.parse(m[1]) : null;
};
const unpackAssets = (manifest) => {
  const out = {};
  for (const [id, e] of Object.entries(manifest || {})) {
    let buf = Buffer.from(e.data, "base64");
    if (e.compressed) buf = zlib.gunzipSync(buf);
    out[id] = { mime: e.mime, buf };
  }
  return out;
};
const stripHelmet = (s) => s.replace(/<helmet>[\s\S]*?<\/helmet>/g, "");
const xdc = (tpl) => {
  const a = tpl.indexOf("<x-dc>"), b = tpl.lastIndexOf("</x-dc>");
  return tpl.slice(a + 6, b);
};

// Clear the old import, but keep media.json (the live site's people, quotes and videos).
fs.mkdirSync(OUT_PAGES, { recursive: true });
for (const f of fs.readdirSync(OUT_PAGES)) if (f !== "media.json") fs.rmSync(path.join(OUT_PAGES, f), { recursive: true, force: true });
fs.rmSync(OUT_ASSETS, { recursive: true, force: true });
fs.mkdirSync(OUT_ASSETS, { recursive: true });

// Write a binary asset once, named by its content, and return its public path.
const written = new Map();
const publish = ({ mime, buf }) => {
  const ext = EXT[mime];
  if (!ext) return null;
  const name = crypto.createHash("sha1").update(buf).digest("hex").slice(0, 12) + "." + ext;
  if (!written.has(name)) { fs.writeFileSync(path.join(OUT_ASSETS, name), buf); written.set(name, true); }
  return "/assets/canvas/" + name;
};

// Read every export once: level 1 holds the pages, level 2 (each page) its own assets.
const bundles = [];
for (const f of fs.readdirSync(SRC_DIR).filter((x) => x.endsWith(".html"))) {
  const top = fs.readFileSync(path.join(SRC_DIR, f), "utf8");
  const files = unpackAssets(grab(top, "manifest"));
  for (const id of grab(top, "page_order") || []) {
    const page = files[id].buf.toString("utf8");
    bundles.push({ from: f, page });
  }
}

// Shared parts: the header and footer logos and the phone icon. The page-level Header and
// Footer name them as /_blob/<hash>; the files ship in the "Shared parts" export. They are
// matched by order of use: header = logo, phone icon; footer = logo.
const sharedSvgs = { Header: [], Footer: [] };
for (const b of bundles) {
  const which = (b.page.match(/<title>WeLink (header|footer)<\/title>/) || [])[1];
  if (!which) continue;
  const assets = unpackAssets(grab(b.page, "manifest"));
  sharedSvgs[which === "header" ? "Header" : "Footer"] = Object.values(assets)
    .filter((a) => a.mime === "image/svg+xml").map((a) => publish(a));
}

const COMPONENTS = {};
const component = (name, assets, ext, tpl) => {
  const uuid = (ext || []).find((e) => e.id === `./${name}.dc.html`)?.uuid;
  if (!uuid || !assets[uuid]) return null;
  return xdc(assets[uuid].buf.toString("utf8"));
};

let count = 0;
const report = [];
for (const b of bundles) {
  const tpl = grab(b.page, "template");
  if (!tpl) continue; // the shared parts have their own template, handled above
  const title = (tpl.match(/<title>([^<]*)<\/title>/) || [])[1];
  if (!title || /^WeLink (header|footer|components)/.test(title)) continue;
  const url = routeFor(title);
  if (!url) { report.push(`SKIPPED (no route): ${title}`); continue; }

  const assets = unpackAssets(grab(b.page, "manifest"));
  const ext = grab(b.page, "ext_resources");

  // Header and Footer: fill in their {{ props }} from the <dc-import> tag.
  let body = stripHelmet(xdc(tpl));
  body = body.replace(/<dc-import\s+name="(Header|Footer)"([^>]*)><\/dc-import>/g, (m, name, attrs) => {
    let inner = component(name, assets, ext);
    if (!inner) return "";
    const prop = (k) => (attrs.match(new RegExp(`\\s${k}="([^"]*)"`)) || [])[1];
    const blobs = [...new Set([...inner.matchAll(/\/_blob\/([0-9a-f]{32})/g)].map((m) => m[1]))];
    blobs.forEach((h, i) => { if (sharedSvgs[name][i]) inner = inner.split("/_blob/" + h).join(sharedSvgs[name][i]); });
    inner = stripHelmet(inner)
      .replace(/\{\{\s*cta\s*\}\}/g, prop("cta") ?? "Check your address")
      .replace(/\{\{\s*ctaHref\s*\}\}/g, prop("cta-href") ?? "https://signup.welink.com");
    return inner.trim();
  });

  // Head: the design tokens and the page stylesheet. (The font files are replaced by the
  // Google Fonts link, the same as the rest of the review site.)
  const head = tpl.slice(0, tpl.indexOf("<body"));
  const styles = [...head.matchAll(/<style[^>]*>([\s\S]*?)<\/style>/g)].map((s) => s[0]);

  // uuid -> public asset path, in the body and in the styles.
  let html = styles.join("\n") + "\n@@BODY@@" + body;
  for (const [id, a] of Object.entries(assets)) {
    if (!html.includes(id)) continue;
    const p = publish(a);
    if (p) html = html.split(id).join(p);
  }
  const [styleBlock, bodyBlock] = html.split("@@BODY@@");

  const page = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${title}</title>
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Albert+Sans:wght@400;500;600;700;900&display=swap">
${styleBlock}
<style>body{margin:0}</style>
</head>
<body>
${bodyBlock.trim()}
</body>
</html>
`;
  const file = path.join(OUT_PAGES, url === "/" ? "index.html" : url.slice(1) + ".html");
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, page);
  count++;
  report.push(`${url.padEnd(48)} ${title}`);
}
console.log(report.join("\n"));
console.log(`\nimported ${count} pages, ${written.size} asset files -> src/canvas/, src/assets/canvas/`);
