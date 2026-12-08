// Snapshots the live welink.com pages into src/ so the review site looks exactly like the real one.
//
//   node build/snapshot.mjs            (re-run any time to refresh from the live site)
//
// What it keeps: the page HTML, WeLink's own Webflow CSS (saved locally), the logos (saved locally),
// and the scripts that make the page work (Webflow runtime, jQuery, GSAP, WeLink's page scripts).
// Images and fonts stay linked from WeLink's Webflow CDN.
//
// What it removes: analytics and ad tags (GTM, Meta Pixel, Amplitude, VWO), the Amazon Connect chat
// widget, reCAPTCHA, the accessibility overlay, Google Places autocomplete (has an API key in it),
// and anything else not on the allow-list below. The review site must not talk to WeLink's systems.
//
// Output:  src/pages/<path>.html   src/assets/css/*.css   src/assets/brand/*
// Then:    node build/build.mjs

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const SRC = path.join(ROOT, "src");
const LIVE = "https://www.welink.com";
const UA = "Mozilla/5.0 (compatible; WeLinkReviewSnapshot)";

// External scripts we keep (everything else is dropped).
const KEEP_SCRIPT_HOSTS = [
  "cdn.prod.website-files.com/", // Webflow runtime, GSAP, Finsweet
  "d3e54v103j8qbb.cloudfront.net/", // jQuery served by Webflow
  "cdn.jsdelivr.net/gh/himanshu201209/Welink", // WeLink's page scripts
  "cdn.plyr.io/", // video player
];
const DROP_SCRIPT_NAMES = [/accessibe/i, /acsbapp/i];
// Inline scripts we keep.
const KEEP_INLINE = [/w-mod-/, /gsap\.registerPlugin/];

const urls = fs.readFileSync(path.join(ROOT, "audit/raw/urls.txt"), "utf8").split(/\r?\n/).map((s) => s.trim()).filter(Boolean);

const pathOf = (u) => new URL(u).pathname.replace(/\/$/, "") || "/";
const fileFor = (p) => (p === "/" ? "index.html" : p.slice(1) + ".html");

async function get(url) {
  const r = await fetch(url, { headers: { "user-agent": UA }, redirect: "follow" });
  return r;
}

function clean(html) {
  // scripts
  html = html.replace(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi, (all, attrs, body) => {
    if (/class="w-json"/.test(attrs)) return all; // Webflow interaction data, needed
    const src = (attrs.match(/\bsrc=["']([^"']+)["']/) || [])[1];
    if (src) {
      const ok = KEEP_SCRIPT_HOSTS.some((h) => src.includes(h)) && !DROP_SCRIPT_NAMES.some((re) => re.test(src));
      return ok ? all : "";
    }
    return KEEP_INLINE.some((re) => re.test(body)) ? all : "";
  });
  // tracking pixels and iframes in <noscript>
  html = html.replace(/<noscript>[\s\S]*?<\/noscript>/gi, "");
  // things we re-inject ourselves
  html = html.replace(/<meta[^>]+name="robots"[^>]*>/gi, "");
  html = html.replace(/<link[^>]+rel="canonical"[^>]*>/gi, "");
  html = html.replace(/<script[^>]+application\/ld\+json[^>]*>[\s\S]*?<\/script>/gi, "");
  return html;
}

async function localize(html, cssSeen) {
  // stylesheets: save locally, point at /assets/css/
  const sheets = [...html.matchAll(/<link[^>]+href="(https:\/\/cdn\.prod\.website-files\.com\/[^"]+\.css)"[^>]*>/g)];
  for (const [tag, href] of sheets) {
    const name = path.basename(new URL(href).pathname);
    const out = path.join(SRC, "assets/css", name);
    if (!cssSeen.has(name)) {
      const r = await get(href);
      if (!r.ok) throw new Error(`css ${href}: ${r.status}`);
      fs.mkdirSync(path.dirname(out), { recursive: true });
      fs.writeFileSync(out, await r.text());
      cssSeen.add(name);
    }
    // drop the integrity hash (we serve our own copy), keep it as a plain local stylesheet
    html = html.replace(tag, `<link href="/assets/css/${name}" rel="stylesheet" type="text/css"/>`);
  }
  // logos: save locally so brand changes are a file swap
  const logos = new Set([...html.matchAll(/https:\/\/cdn\.prod\.website-files\.com\/[^"' )]+?_(Logo[^"' )]*?\.svg)/gi)].map((m) => m[0]));
  for (const url of logos) {
    const name = decodeURIComponent(path.basename(new URL(url).pathname)).replace(/^[0-9a-f]+_/, "").replace(/\s+/g, "-").toLowerCase();
    const out = path.join(SRC, "assets/brand", name);
    if (!fs.existsSync(out)) {
      const r = await get(url);
      if (r.ok) {
        fs.mkdirSync(path.dirname(out), { recursive: true });
        fs.writeFileSync(out, Buffer.from(await r.arrayBuffer()));
      }
    }
    html = html.split(url).join(`/assets/brand/${name}`);
  }
  return html;
}

const tasks = urls.map((u) => ({ url: u, p: pathOf(u) }));
const have = new Set(tasks.map((t) => t.p));
const cssSeen = new Set();
const results = [];
let next = 0;

async function worker() {
  while (next < tasks.length) {
    const t = tasks[next++];
    try {
      const r = await get(t.url);
      if (!r.ok) { results.push({ ...t, status: r.status }); continue; }
      const ct = r.headers.get("content-type") || "";
      if (!ct.includes("text/html")) { results.push({ ...t, status: `skip ${ct}` }); continue; }
      let html = await r.text();
      if (/w-password-page|wf-password/.test(html)) { results.push({ ...t, status: "password page" }); continue; }
      html = clean(html);
      html = await localize(html, cssSeen);
      t.html = html;
      results.push({ ...t, status: 200 });
    } catch (e) {
      results.push({ ...t, status: `error ${e.message}` });
    }
  }
}
await Promise.all(Array.from({ length: 5 }, worker));

// second pass: keep navigation inside the review site
const ok = results.filter((r) => r.status === 200);
const kept = new Set(ok.map((r) => r.p));
fs.rmSync(path.join(SRC, "pages"), { recursive: true, force: true });
for (const r of ok) {
  const html = r.html.replace(/href="(https?:\/\/(?:www\.)?welink\.com)?(\/[^"#?]*)?([?#][^"]*)?"/g, (all, host, p = "/", rest = "") => {
    if (!host && !p) return all;
    const clean = p.replace(/\/$/, "") || "/";
    return kept.has(clean) ? `href="${clean}${rest}"` : all;
  });
  const out = path.join(SRC, "pages", fileFor(r.p));
  fs.mkdirSync(path.dirname(out), { recursive: true });
  fs.writeFileSync(out, html);
}

results.sort((a, b) => a.p.localeCompare(b.p));
for (const r of results) console.log(String(r.status).padEnd(14), r.p);
console.log(`\n${ok.length} pages saved to src/pages, ${cssSeen.size} stylesheets, from ${tasks.length} URLs`);
