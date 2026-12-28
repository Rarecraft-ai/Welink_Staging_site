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
import { makeTemplates } from "./template.mjs";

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

// For a page that brings its own JSON-LD: the nodes of our schema whose @type the page does not
// already have (for example Article and BreadcrumbList on Claire's article, which has only FAQPage).
const typesIn = (node, out = new Set()) => {
  if (Array.isArray(node)) node.forEach((n) => typesIn(n, out));
  else if (node && typeof node === "object") {
    [].concat(node["@type"] || []).forEach((t) => out.add(t));
    Object.values(node).forEach((v) => typesIn(v, out));
  }
  return out;
};
const jsonLd = (html) => [...html.matchAll(/<script[^>]*application\/ld\+json[^>]*>([\s\S]*?)<\/script>/g)].map((m) => JSON.parse(m[1]));
function missingSchema(html, schema) {
  if (!schema) return "";
  const have = typesIn(jsonLd(html));
  const nodes = jsonLd(schema).flatMap((d) => d["@graph"] || [d])
    .filter((n) => ![].concat(n["@type"] || []).some((t) => have.has(t)));
  return nodes.length
    ? `<script type="application/ld+json">${JSON.stringify({ "@context": "https://schema.org", "@graph": nodes })}</script>`
    : "";
}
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
const indexable = [];
let count = 0;
let withSchema = 0;
let skipped = 0;

// Two views of the site (Suraj, 10 Dec):
//   Proposed (/...)          src/proposed/<page>.html where one exists, else the live snapshot.
//   Current  (/current/...)  the live snapshot as it is; pages that only exist in Proposed get a short note.
// A small switch on every page jumps to the same page in the other view.
const proposedDir = path.join(SRC, "proposed");
const relOf = (dir, f) => path.relative(dir, f).split(path.sep).join("/");
const snapshot = new Map(walk(pagesDir).map((f) => [relOf(pagesDir, f), f]));
const proposed = new Map(fs.existsSync(proposedDir) ? walk(proposedDir).map((f) => [relOf(proposedDir, f), f]) : []);
const urlOf = (rel) => (rel === "index.html" ? "/" : "/" + rel.replace(/\.html$/, ""));
const CURRENT = "/current";

const newPageNote = (urlPath) => `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>Not on the live site yet | WeLink review site</title>
<meta name="description" content="This page is new in the proposed site. welink.com has no page at ${urlPath} today.">
<style>body{margin:0;font-family:system-ui,sans-serif;color:#14284B;background:#fff}main{max-width:560px;margin:18vh auto;padding:0 16px}a{color:#3B54C4}</style>
</head><body><main><h1>Not on the live site yet</h1>
<p>${urlPath} is a new page in the proposed site. welink.com has no page here today${urlPath === "/faqs" ? " (the live /faqs page is password-protected)" : ""}.</p>
<p><a href="${urlPath}">See the proposed page</a></p></main></body></html>`;

function viewSwitch(view, urlPath, changed) {
  const cur = urlPath === "/" ? `${CURRENT}/` : CURRENT + urlPath;
  const pill = (label, href, on) => on
    ? `<span style="padding:6px 12px;border-radius:999px;background:#14284B;color:#fff">${label}</span>`
    : `<a href="${href}" style="padding:6px 12px;border-radius:999px;color:#14284B;text-decoration:none">${label}</a>`;
  return `<div class="rv-switch" role="navigation" aria-label="Review site view" style="position:fixed;left:12px;bottom:12px;z-index:2147483000;display:flex;align-items:center;gap:2px;padding:4px;border-radius:999px;background:#fff;box-shadow:0 2px 12px rgba(20,40,75,.25);font:600 13px/1 system-ui,sans-serif">` +
    pill("Proposed", urlPath, view === "proposed") + pill("Current", cur, view === "current") +
    (changed ? `<span style="padding:0 10px 0 6px;font-weight:500;color:#C24E2A">Changed page</span>` : "") +
    `</div><style>body:has(.cl-bar.is-shown) .rv-switch{bottom:88px!important}</style>`;
}

// In the Current view, links between pages stay in the Current view.
const toCurrent = (html) =>
  html.replace(/href="\/(?!\/|assets\/|current\/)([^"]*)"/g, (m, p) => `href="${CURRENT}/${p}"`);

// In the Proposed view Claire's page (src/proposed) wins, then the Clean line design page
// (src/canvas), then the snapshot with the brand layer. The Current view is always the plain snapshot.
const canvas = new Map(canvasFiles.map((f) => [relOf(canvasDir, f), f]));

// A renamed page (28 Dec: /welink-business -> /business) has no live page under its new name,
// so its Current view shows the live page under the old name, which redirects here.
const relOfUrl = (u) => (u === "/" ? "index.html" : u.slice(1) + ".html");
const liveUnderOldName = new Map(redirects
  .filter((r) => r.to.startsWith("/") && !snapshot.has(relOfUrl(r.to)) && snapshot.has(relOfUrl(r.from)))
  .map((r) => [relOfUrl(r.to), snapshot.get(relOfUrl(r.from))]));

const builds = [];
for (const rel of new Set([...snapshot.keys(), ...proposed.keys(), ...canvas.keys()])) {
  const urlPath = urlOf(rel);
  const changed = proposed.has(rel) || canvas.has(rel);
  const kind = proposed.has(rel) ? "proposed" : canvas.has(rel) ? "canvas" : "snapshot";
  builds.push({ rel, urlPath, view: "proposed", kind, file: proposed.get(rel) || canvas.get(rel) || snapshot.get(rel), changed });
  builds.push({ rel: `current/${rel}`, urlPath, view: "current", kind: "current", file: snapshot.get(rel) || liveUnderOldName.get(rel), changed });
}

// Legal pages, the blog and its articles have no Claire page; in the Proposed view they are set in
// her template (header, footer, column, type) from the snapshot's content. See build/template.mjs.
const template = BRAND ? makeTemplates(proposedDir, pagesDir, redirected) : null;

for (const { rel, urlPath, view, kind, file, changed } of builds) {
  if (redirected.has(urlPath)) { skipped++; continue; }
  const slug = urlPath.split("/").pop();
  const pageSchema = urlPath === "/" ? "" : schemaFile(slug);
  if (pageSchema && view === "proposed") withSchema++;

  let templated = null;
  if (template && view === "proposed" && kind !== "proposed") {
    const src = snapshot.get(rel) ? fs.readFileSync(snapshot.get(rel), "utf8") : "";
    templated = template(src, urlPath);
  }
  const isCanvas = kind === "canvas" && !templated;
  const branded = BRAND && kind === "snapshot" && !templated;
  let html = templated || (file ? fs.readFileSync(file, "utf8") : newPageNote(urlPath));
  if (!html.includes("</head>")) throw new Error(`${rel}: no </head>`);
  if (isCanvas) html = applyKit(applyMedia(html, urlPath));
  else if (branded) html = applyBrand(html, urlPath); // first, so titles and Open Graph use the new wording
  if (view === "current") html = toCurrent(html);
  html = html.replace(/<body([^>]*)>/, (m) => `${m}\n${viewSwitch(view, urlPath, changed)}`);

  // Pages that bring their own head tags (Claire's HTML, 16 Dec) keep their own JSON-LD; we only
  // swap their canonical and robots tags for ours so there is one of each and the site stays noindex.
  const ownSchema = /application\/ld\+json/.test(html);
  html = html
    .replace(/<link rel="canonical"[^>]*>\s*/g, "")
    .replace(/<meta name="robots"[^>]*>\s*/g, "");

  const inject = [
    `<meta name="robots" content="noindex, nofollow">`,
    `<link rel="canonical" href="${PROD}${urlPath}">`,
    openGraph(html, urlPath),
    branded ? BRAND_HEAD : "",
    branded ? `<link rel="stylesheet" href="/assets/brand.css">` : "",
    isCanvas ? MEDIA_HEAD : "",
    isCanvas ? KIT_HEAD : "",
    ownSchema && /"@type":\s*"Organization"/.test(html) ? "" : sitewide,
    ownSchema ? missingSchema(html, pageSchema) : pageSchema,
  ].filter(Boolean).join("\n");

  html = markSpanish(fixPrivacyLink(html));
  html = html.replace("</head>", `${inject}\n</head>`).replace("</body>", `${FORM_GUARD}\n</body>`);

  const out = path.join(OUT, rel);
  fs.mkdirSync(path.dirname(out), { recursive: true });
  fs.writeFileSync(out, html);
  if (view === "proposed" && !noindex.has(urlPath)) indexable.push(urlPath);
  count++;
}

// Netlify redirects. Source pages are not built, so a plain 301 applies. Same rules inside /current.
const rules = redirects.flatMap((r) => [
  `${r.from}  ${r.to}  301`,
  ...(r.from.startsWith("/") && r.to.startsWith("/") ? [`${CURRENT}${r.from}  ${CURRENT}${r.to}  301`] : []),
]);
fs.writeFileSync(path.join(OUT, "_redirects"), rules.join("\n") + "\n");

// The review site itself stays out of search. The production draft is agentic/robots.txt.
fs.writeFileSync(path.join(OUT, "robots.txt"), "User-agent: *\nDisallow: /\n");

// What Webflow's auto-generated sitemap should list once the noindex and redirect settings are in.
const sitemap = indexable.sort().map((p) => `  <url><loc>${PROD}${p === "/" ? "/" : p}</loc></url>`).join("\n");
fs.writeFileSync(path.join(OUT, "sitemap.xml"),
  `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${sitemap}\n</urlset>\n`);

const llms = read(path.join(ROOT, "agentic/llms.txt"));
if (llms) fs.writeFileSync(path.join(OUT, "llms.txt"), llms + "\n");

console.log(
  `built ${count} pages in two views (${canvas.size} Clean line design pages, ${proposed.size} proposed pages; ` +
  `${withSchema} with page-level schema, ${skipped} redirected, ${indexable.length} in the target sitemap) -> site/`
);
