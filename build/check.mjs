// Checks every built page against the plan's "How we check it" list.
//
//   node build/build.mjs && node build/check.mjs
//
// TECHNICAL (ours, must be zero): canonical, noindex on the review copy, valid JSON-LD,
//   Organization schema, Open Graph title/description/image, site files present.
// CONTENT (Suraj's drafts fix these): one H1, title 50-60 characters, a description,
//   wording the Fact Sheet rules out, links that point at redirected URLs.
// Writes the full list to site/check-report.md and exits 1 if any technical check fails.

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const SITE = path.join(ROOT, "site");

const walk = (d) => fs.readdirSync(d, { withFileTypes: true }).flatMap((e) =>
  e.isDirectory() ? walk(path.join(d, e.name)) : [path.join(d, e.name)]);

const BANNED = [
  [/nationwide/i, "'nationwide'"],
  [/fiber[- ]fast/i, "'Fiber-fast'"],
  [/wireless fiber/i, "'Wireless Fiber'"],
  [/\b8x faster\b/i, "'8x faster'"],
  [/10x faster/i, "'10x faster'"],
  [/tucson/i, "Tucson"],
  [/schuylkill/i, "Schuylkill Haven"],
  [/\bdallas\b/i, "Dallas"],
  [/north texas|frisco|mckinney/i, "North Texas, Frisco or McKinney"],  [/select areas in arizona/i, "'select areas in Arizona'"],
  [/833\)?[ .-]?512[ .-]?0794/, "phone (833) 512-0794"],
  [/hello@welink\.com/i, "hello@welink.com"],
];

const redirectFrom = new Set(
  fs.readFileSync(path.join(SITE, "_redirects"), "utf8").split("\n").map((l) => l.split(/\s+/)[0]).filter(Boolean)
);

const tech = [];
const content = [];
const pages = walk(SITE).filter((f) => f.endsWith(".html") && !f.includes(`${path.sep}assets${path.sep}`));

for (const f of pages) {
  const rel = "/" + path.relative(SITE, f).split(path.sep).join("/").replace(/(index)?\.html$/, "");
  const html = fs.readFileSync(f, "utf8");
  const head = html.slice(0, html.indexOf("</head>"));
  const body = html.slice(html.indexOf("<body"));
  const t = (m) => tech.push(`${rel}: ${m}`);
  const c = (m) => content.push(`${rel}: ${m}`);

  const canon = [...head.matchAll(/rel="canonical" href="([^"]+)"/g)].map((m) => m[1]);
  if (canon.length !== 1) t(`${canon.length} canonical tags`);
  else if (!canon[0].startsWith("https://www.welink.com/")) t(`canonical ${canon[0]}`);
  if (!/name="robots" content="noindex/.test(head)) t("no noindex (review copy must stay out of search)");
  for (const k of ["og:title", "og:description", "og:image"]) if (!head.includes(`property="${k}"`)) t(`no ${k}`);

  const ld = [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)];
  let hasOrg = false;
  for (const m of ld) {
    try { const j = JSON.parse(m[1]); if (JSON.stringify(j).includes('"Organization"')) hasOrg = true; }
    catch (e) { t(`JSON-LD does not parse: ${e.message}`); }
  }
  if (!hasOrg) t("no Organization schema");

  const h1 = (body.match(/<h1[\s>]/g) || []).length;
  if (h1 !== 1) c(`${h1} H1 tags (plan: exactly one)`);
  const title = (head.match(/<title>([^<]*)<\/title>/) || [])[1] || "";
  const tl = title.replace(/&amp;/g, "&").length;
  if (tl < 50 || tl > 60) c(`title is ${tl} characters (plan: 50-60): "${title}"`);
  if (!/name="description"/.test(head)) c("no meta description");
  const text = body.replace(/<script[\s\S]*?<\/script>/g, "").replace(/<style[\s\S]*?<\/style>/g, "");
  const seo = title + " " + ((head.match(/content="([^"]*)" name="description"/) || [])[1] || "");
  for (const [re, label] of BANNED) {
    if (re.test(seo)) c(`${label} in the title or description`);
    else if (re.test(text.replace(/<[^>]+>/g, " "))) c(`${label} on the page`);
  }
  const stale = [...new Set([...body.matchAll(/href="(\/[^"#?]*)"/g)].map((m) => m[1].replace(/\/$/, "")).filter((h) => redirectFrom.has(h)))];
  if (stale.length) c(`links to redirected URLs: ${stale.join(", ")}`);
}

for (const f of ["robots.txt", "sitemap.xml", "llms.txt", "_redirects", "assets/og/welink-og.png"])
  if (!fs.existsSync(path.join(SITE, f))) tech.push(`site/${f} missing`);
for (const f of ["agentic/robots.txt", "agentic/noindex.txt", "agentic/schema/sitewide.html"])
  if (!fs.existsSync(path.join(ROOT, f))) tech.push(`${f} missing`);

const byPage = (list) => list.join("\n");
const report = `# Site check\n\n${pages.length} pages.\n\n## Technical: ${tech.length}\n\n${byPage(tech) || "None."}\n\n` +
  `## Content (for the page drafts): ${content.length}\n\n${byPage(content) || "None."}\n`;
fs.writeFileSync(path.join(SITE, "check-report.md"), report.replace(/^(\/.*)$/gm, "- $1"));

console.log(`${pages.length} pages checked`);
console.log(`technical issues: ${tech.length}`);
tech.forEach((x) => console.log("  " + x));
const counts = {};
for (const x of content) { const k = x.split(": ")[1].replace(/".*"|\d+/g, "#").replace(/: .*/, ""); counts[k] = (counts[k] || 0) + 1; }
console.log(`content issues: ${content.length} (full list in site/check-report.md)`);
Object.entries(counts).sort((a, b) => b[1] - a[1]).forEach(([k, n]) => console.log(`  ${n}  ${k}`));
process.exit(tech.length ? 1 : 0);
