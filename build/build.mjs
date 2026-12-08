// Builds the review site.
//
//   src/pages/*.html  (snapshot of welink.com, see build/snapshot.mjs)
//   src/assets/*      (WeLink's CSS, logos, and brand.css for the brand changes)
//        |
//        v  node build/build.mjs
//   site/             (what Netlify / Vercel serve)
//
// Per page it applies the brand layer (build/brand.mjs; BRAND=off to skip) and adds: noindex, a canonical to www.welink.com, the JSON-LD from agentic/schema/,
// our brand.css, and a guard that stops forms from submitting anywhere.
// The whole site is noindex: this is a review copy of a real company's site.
//
// Usage: node build/build.mjs        (no dependencies)

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { applyBrand } from "./brand.mjs";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const SRC = path.join(ROOT, "src");
const OUT = path.join(ROOT, "site");
const PROD = "https://www.welink.com";
const BRAND = process.env.BRAND !== "off"; // BRAND=off builds the plain copy of the live site

const read = (f) => (fs.existsSync(f) ? fs.readFileSync(f, "utf8").trim() : "");
const schemaFile = (name) => read(path.join(ROOT, "agentic/schema", `${name}.html`));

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

fs.rmSync(OUT, { recursive: true, force: true });
fs.mkdirSync(OUT, { recursive: true });
fs.cpSync(path.join(SRC, "assets"), path.join(OUT, "assets"), { recursive: true });

const sitewide = schemaFile("sitewide");
const pagesDir = path.join(SRC, "pages");
let count = 0;
let withSchema = 0;

for (const file of walk(pagesDir)) {
  const rel = path.relative(pagesDir, file).split(path.sep).join("/");
  const urlPath = rel === "index.html" ? "/" : "/" + rel.replace(/\.html$/, "");
  const slug = urlPath.split("/").pop();
  const pageSchema = urlPath === "/" ? "" : schemaFile(slug);
  if (pageSchema) withSchema++;

  const inject = [
    `<meta name="robots" content="noindex, nofollow">`,
    `<link rel="canonical" href="${PROD}${urlPath}">`,
    BRAND ? `<link rel="stylesheet" href="/assets/brand.css">` : "",
    sitewide,
    pageSchema,
  ].filter(Boolean).join("\n");

  let html = fs.readFileSync(file, "utf8");
  if (BRAND) html = applyBrand(html, urlPath);
  if (!html.includes("</head>")) throw new Error(`${rel}: no </head>`);
  html = html.replace("</head>", `${inject}\n</head>`).replace("</body>", `${FORM_GUARD}\n</body>`);

  const out = path.join(OUT, rel);
  fs.mkdirSync(path.dirname(out), { recursive: true });
  fs.writeFileSync(out, html);
  count++;
}

fs.writeFileSync(path.join(OUT, "robots.txt"), "User-agent: *\nDisallow: /\n");
console.log(`built ${count} pages${BRAND ? " with brand draft 1" : " (plain live copy)"} (${withSchema} with page-level schema) -> site/`);
