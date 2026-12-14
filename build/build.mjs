// Builds the review site.
//
//   src/pages/*.html  (snapshot of welink.com, see build/snapshot.mjs)
//   src/assets/*      (WeLink's CSS, logos, the OG image, and brand.css for the brand changes)
//   agentic/*         (schema, robots draft, redirects, noindex list, llms.txt)
//        |
//        v  node build/build.mjs
//   site/             (what Netlify / Vercel serve)
//
// Per page it adds: noindex, a canonical to www.welink.com, Open Graph tags where missing,
// the JSON-LD from agentic/schema/, our brand.css, and a guard that stops forms from submitting.
// Site-wide fixes from the plan: the cookie banner links to /privacy, Spanish text is marked lang="es".
// Redirect sources from agentic/redirects.csv are not built; site/_redirects sends them on (Netlify).
// The whole site is noindex: this is a review copy of a real company's site.
//
// Usage: node build/build.mjs        (no dependencies)

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { applyBrand, BRAND_HEAD, writeTokenVars } from "./brand.mjs";
import { applyMedia, MEDIA_HEAD } from "./media.mjs";
import { applyKit, KIT_HEAD } from "./kit.mjs";

// The brand layer (build/brand.mjs + src/assets/brand.css): the Clean line brand kit.
// BRAND=off builds the plain copy of the live site.
const BRAND = process.env.BRAND !== "off";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const SRC = path.join(ROOT, "src");
const OUT = path.join(ROOT, "site");
const PROD = "https://www.welink.com";
// Where the OG image is served from: the Netlify deploy URL when built there, else production.
const ASSET_BASE = process.env.URL || PROD;
const OG_IMAGE = `${ASSET_BASE}/assets/og/welink-og.png`;

const read = (f) => (fs.existsSync(f) ? fs.readFileSync(f, "utf8").trim() : "");
const schemaFile = (name) => read(path.join(ROOT, "agentic/schema", `${name}.html`));
const facts = JSON.parse(read(path.join(ROOT, "agentic/facts.json")));

const FORM_GUARD = `<script>
document.addEventListener("submit", function (e) {
  e.preventDefault(); e.stopImmediatePropagation();
  alert("This is a review copy of the WeLink site. Forms are switched off.");
}, true);
</script>`;

function walk(dir) {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((d) =>
    d.isDirectory() ? walk(path.join(dir, d.name)) : [path.join(dir, d.name)]
  );
}

// agentic/redirects.csv: old_path,new_path,reason,... (reason may be quoted)
function readRedirects() {
  const lines = read(path.join(ROOT, "agentic/redirects.csv")).split(/\r?\n/).slice(1);
  return lines.filter(Boolean).map((l) => {
    const [from, to] = l.split(",");
    return { from: from.trim(), to: to.trim() };
  });
}

// agentic/noindex.txt: one path per line, # comments
const noindex = new Set(
  read(path.join(ROOT, "agentic/noindex.txt")).split(/\r?\n/).map((l) => l.trim()).filter((l) => l.startsWith("/"))
);

const attr = (html, re) => (html.match(re) || [])[1];
const hasMeta = (html, key) => new RegExp(`(property|name)="${key}"`).test(html);

function openGraph(html, urlPath) {
  const title = attr(html, /<title>([^<]*)<\/title>/);
  const desc =
    attr(html, /<meta content="([^"]*)" name="description"/) ||
    attr(html, /<meta name="description" content="([^"]*)"/) ||
    facts.description;
  const tags = [
    ["og:title", title],
    ["og:description", desc],
    ["og:type", urlPath.startsWith("/articles/") ? "article" : "website"],
    ["og:url", `${PROD}${urlPath}`],
    ["og:site_name", "WeLink"],
    ["og:image", OG_IMAGE],
    ["og:image:width", "1200"],
    ["og:image:height", "630"],
    ["og:image:alt", "WeLink: fixed wireless internet for homes and businesses"],
  ]
    .filter(([k, v]) => v && !hasMeta(html, k))
    .map(([k, v]) => `<meta property="${k}" content="${v}">`);
  if (!hasMeta(html, "twitter:card")) tags.push(`<meta name="twitter:card" content="summary_large_image">`);
  return tags.join("\n");
}

// Plan: the cookie banner's "Privacy Policy" link goes to /privacy, not /network-management-policy.
const fixPrivacyLink = (html) =>
  html.replace(/href="[^"]*\/network-management-policy"([^>]*>\s*Privacy Policy)/g, 'href="/privacy"$1');

// Mark Spanish paragraphs and headings with lang="es" so screen readers and crawlers read them right.
const ES = ["de", "y", "el", "la", "un", "vez", "bajo", "costo", "velocidad", "brecha", "para", "que", "una", "los", "las", "del", "con", "por", "nuestro", "nuestra", "cada", "hogar", "vecindario", "también", "está", "sus", "acceso"];
function markSpanish(html) {
  return html.replace(/<(p|h[1-6]|li)(\s[^>]*)?>([\s\S]*?)<\/\1>/g, (m, tag, attrs = "", inner) => {
    if (/\slang=/.test(attrs)) return m;
    const words = new Set(inner.replace(/<[^>]+>/g, " ").split(/[^\p{L}]+/u));
    const hits = ES.filter((w) => words.has(w)).length;
    return hits >= 3 ? `<${tag}${attrs} lang="es">${inner}</${tag}>` : m;
  });
}

fs.rmSync(OUT, { recursive: true, force: true, maxRetries: 10, retryDelay: 100 });
fs.mkdirSync(OUT, { recursive: true });
fs.cpSync(path.join(SRC, "assets"), path.join(OUT, "assets"), { recursive: true });
if (BRAND) writeTokenVars(OUT, SRC);

const redirects = readRedirects();
const redirected = new Set(redirects.map((r) => r.from));
const sitewide = schemaFile("sitewide");
const pagesDir = path.join(SRC, "pages");
// The Clean line pages designed in Canvas (build/import-canvas.mjs). On the same URL they
// replace the snapshot page. They already carry the brand, so applyBrand and brand.css skip them.
const canvasDir = path.join(SRC, "canvas");
const canvasFiles = BRAND && fs.existsSync(canvasDir) ? walk(canvasDir).filter((f) => f.endsWith(".html")) : [];
const toUrl = (rel) => (rel === "index.html" ? "/" : "/" + rel.replace(/.html$/, ""));
const canvasUrls = new Set(canvasFiles.map((f) => toUrl(path.relative(canvasDir, f).split(path.sep).join("/"))));
const entries = [
  ...walk(pagesDir).map((file) => ({ file, rel: path.relative(pagesDir, file).split(path.sep).join("/"), canvas: false })),
  ...canvasFiles.map((file) => ({ file, rel: path.relative(canvasDir, file).split(path.sep).join("/"), canvas: true })),
].filter((e) => e.canvas || !canvasUrls.has(toUrl(e.rel)));
const indexable = [];
let count = 0;
let withSchema = 0;
let skipped = 0;

for (const { file, rel, canvas } of entries) {
  const urlPath = toUrl(rel);
  if (redirected.has(urlPath)) { skipped++; continue; }
  const slug = urlPath.split("/").pop();
  const pageSchema = urlPath === "/" ? "" : schemaFile(slug);
  if (pageSchema) withSchema++;

  let html = fs.readFileSync(file, "utf8");
  if (!html.includes("</head>")) throw new Error(`${rel}: no </head>`);
  if (canvas) html = applyKit(applyMedia(html, urlPath));
  else if (BRAND) html = applyBrand(html, urlPath); // first, so titles and Open Graph use the new wording

  const inject = [
    `<meta name="robots" content="noindex, nofollow">`,
    `<link rel="canonical" href="${PROD}${urlPath}">`,
    openGraph(html, urlPath),
    BRAND && !canvas ? BRAND_HEAD : "",
    BRAND && !canvas ? `<link rel="stylesheet" href="/assets/brand.css">` : "",
    canvas ? MEDIA_HEAD : "",
    canvas ? KIT_HEAD : "",
    sitewide,
    pageSchema,
  ].filter(Boolean).join("\n");

  html = markSpanish(fixPrivacyLink(html));
  html = html.replace("</head>", `${inject}\n</head>`).replace("</body>", `${FORM_GUARD}\n</body>`);

  const out = path.join(OUT, rel);
  fs.mkdirSync(path.dirname(out), { recursive: true });
  fs.writeFileSync(out, html);
  if (!noindex.has(urlPath)) indexable.push(urlPath);
  count++;
}

// Netlify redirects. Source pages are not built, so a plain 301 applies.
fs.writeFileSync(path.join(OUT, "_redirects"), redirects.map((r) => `${r.from}  ${r.to}  301`).join("\n") + "\n");

// The review site itself stays out of search. The production draft is agentic/robots.txt.
fs.writeFileSync(path.join(OUT, "robots.txt"), "User-agent: *\nDisallow: /\n");

// What Webflow's auto-generated sitemap should list once the noindex and redirect settings are in.
const sitemap = indexable.sort().map((p) => `  <url><loc>${PROD}${p === "/" ? "/" : p}</loc></url>`).join("\n");
fs.writeFileSync(path.join(OUT, "sitemap.xml"),
  `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${sitemap}\n</urlset>\n`);

const llms = read(path.join(ROOT, "agentic/llms.txt"));
if (llms) fs.writeFileSync(path.join(OUT, "llms.txt"), llms + "\n");

console.log(
  `built ${count} pages${BRAND ? ` in the Clean line brand (${canvasFiles.length} of them from Canvas)` : " (plain live copy)"} (${withSchema} with page-level schema, ${skipped} redirected, ` +
  `${indexable.length} in the target sitemap) -> site/`
);
