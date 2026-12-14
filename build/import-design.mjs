// Imports the WeLink "Clean line" website design (the Claude design project, built to Claire's
// brand kit Draft 3) into the repo.
//
//   node build/import-design.mjs [design/clean-line]
//
// The design project is a folder of pages, one <Name>.dc.html per page, plus Header.dc.html and
// Footer.dc.html (shared parts) and welink-site.css (one stylesheet for every page). The copy in
// design/clean-line/ is the source of truth here; replace it with a newer download and re-run.
//
// This reads the files as data (their small "DCLogic" scripts are not run) and writes:
//
//   src/canvas/<url>.html       one finished static page per URL, header and footer filled in
//   src/assets/welink-site.css  the design's stylesheet
//
// build/build.mjs then adds the technical layer, build/media.mjs the live site's people and
// videos, and build/kit.mjs the font files and the address check behaviour.

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const SRC_DIR = path.resolve(ROOT, process.argv[2] || "design/clean-line");
const OUT_PAGES = path.join(ROOT, "src/canvas");
const OUT_CSS = path.join(ROOT, "src/assets/welink-site.css");

// Design file -> URL on the site. Components.dc.html (the building blocks board) is not a page.
const ROUTES = {
  "Main.dc.html": "/",
  "Plans.dc.html": "/plans",
  "Business.dc.html": "/welink-business",
  "Apartments.dc.html": "/apartments",
  "HowToOrder.dc.html": "/how-to-order",
  "WhereWeServe.dc.html": "/where-we-serve",
  "LasVegas.dc.html": "/las-vegas",
  "Phoenix.dc.html": "/phoenix",
  "LosAngeles.dc.html": "/los-angeles-california",
  "LACounty.dc.html": "/lacounty",
  "Faq.dc.html": "/faqs",
  "Contact.dc.html": "/contact-us",
  "HowItWorks.dc.html": "/how-it-works",
  "About.dc.html": "/about-us",
  "Careers.dc.html": "/careers",
  "MediaKit.dc.html": "/media-kit",
  "NetworkHomes.dc.html": "/network-homes",
  "Blog.dc.html": "/blog",
  "Article.dc.html": "/articles/what-is-mesh-wifi-and-how-does-it-work",
  "Legal.dc.html": "/terms-of-use",
};

const read = (f) => fs.readFileSync(path.join(SRC_DIR, f), "utf8");
// Content credentials embedded in each drawing: large, and not needed on the web page.
const clean = (s) => s.replace(/<metadata>[\s\S]*?<\/metadata>\s*/g, "");
const xdc = (s) => {
  const a = s.indexOf("<x-dc>"), b = s.lastIndexOf("</x-dc>");
  if (a < 0 || b < 0) throw new Error("no <x-dc> block");
  return s.slice(a + 6, b).replace(/<helmet>[\s\S]*?<\/helmet>/g, "").trim();
};
const attr = (attrs, k) => (attrs.match(new RegExp(`\\s${k}="([^"]*)"`)) || [])[1];

const header = clean(xdc(read("Header.dc.html")));
const footer = clean(xdc(read("Footer.dc.html")));
const PARTS = {
  Header: (attrs) =>
    header
      .replace(/\{\{\s*cta\s*\}\}/g, attr(attrs, "cta") ?? "Check your address")
      .replace(/\{\{\s*ctaHref\s*\}\}/g, attr(attrs, "cta-href") ?? "https://signup.welink.com"),
  Footer: () => footer,
};

// Clear the old import, but keep media.json (the live site's people, quotes and videos).
fs.mkdirSync(OUT_PAGES, { recursive: true });
for (const f of fs.readdirSync(OUT_PAGES)) if (f !== "media.json") fs.rmSync(path.join(OUT_PAGES, f), { recursive: true, force: true });
fs.rmSync(path.join(ROOT, "src/assets/canvas"), { recursive: true, force: true }); // the first Canvas import's files
fs.copyFileSync(path.join(SRC_DIR, "welink-site.css"), OUT_CSS);

const report = [];
for (const [file, url] of Object.entries(ROUTES)) {
  const src = read(file);
  const title = (src.match(/<title>([^<]*)<\/title>/) || [])[1];
  let body = clean(xdc(src)).replace(/<dc-import\s+name="(\w+)"([^>]*)><\/dc-import>/g, (m, name, attrs) => {
    if (!PARTS[name]) throw new Error(`${file}: unknown part ${name}`);
    return PARTS[name](attrs);
  });
  if (/\{\{|<dc-|<x-dc|\/_blob\//.test(body)) throw new Error(`${file}: unresolved design markup`);

  const page = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${title}</title>
<link rel="stylesheet" href="/assets/welink-site.css">
<style>body{margin:0}</style>
</head>
<body>
${body}
</body>
</html>
`;
  const out = path.join(OUT_PAGES, url === "/" ? "index.html" : url.slice(1) + ".html");
  fs.mkdirSync(path.dirname(out), { recursive: true });
  fs.writeFileSync(out, page);
  report.push(`${url.padEnd(50)} ${file}`);
}
console.log(report.join("\n"));
console.log(`\nimported ${report.length} pages from ${path.relative(ROOT, SRC_DIR)} -> src/canvas/, src/assets/welink-site.css`);
