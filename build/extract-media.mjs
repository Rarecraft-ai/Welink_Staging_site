// Pulls the people, customer quotes and customer videos out of the snapshot of welink.com
// (src/pages/) into src/canvas/media.json. The Clean line pages get these at build time
// (build/media.mjs). Run it again after `node build/snapshot.mjs` if the live site changes.
//
// Photos and thumbnails stay on WeLink's own CDN (the review site links to them, as the
// snapshot already does). Nothing is downloaded.
//
// Usage: node build/extract-media.mjs

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const PAGES = path.join(ROOT, "src/pages");
const read = (f) => fs.readFileSync(path.join(PAGES, f), "utf8");
const text = (s) =>
  s.replace(/<[^>]+>/g, "").replace(/&#x27;/g, "'").replace(/&amp;/g, "&").replace(/&quot;/g, '"').replace(/\s+/g, " ").trim();
const section = (html, cls) => {
  const i = html.indexOf(`class="${cls}`);
  return i < 0 ? "" : html.slice(i, html.indexOf("</section>", i));
};

// --- Leadership (About page) ---
const about = section(read("about-us.html"), "sec_about-leadership");
const leaders = [...about.matchAll(/<img src="([^"]+)"[^>]*alt="([^"]*)"[^>]*class="leadership-image"[\s\S]*?class="text-block-6">([^<]*)<\/div>[\s\S]*?class="leadership-position">([^<]*)</g)]
  .map((m) => ({ name: text(m[3]), title: text(m[4]), photo: m[1] }));

// --- Customer quotes and videos (home page marquee) ---
const home = section(read("index.html"), "sec_home_testimonial");
const quotes = [];
const videos = [];
for (const card of home.split('class="testimonial-holder"').slice(1)) {
  const paras = [...card.matchAll(/<p class="testimonial_desc([^"]*)"[^>]*>([\s\S]*?)<\/p>/g)].map((m) => text(m[2]));
  const quote = paras[0];
  const who = (paras[1] || "").replace(/^[–-]\s*/, "");
  if (quote && !quotes.some((q) => q.text === quote)) quotes.push({ text: quote, who: who || null });
  const yt = (card.match(/"url": "([^"]*)"/) || [])[1];
  const id = yt && (yt.match(/(?:youtu\.be\/|v=)([\w-]{11})/) || [])[1];
  const thumb = (card.match(/<img card-img[^>]*src="([^"]+)"/) || [])[1];
  if (id && !videos.some((v) => v.id === id)) videos.push({ id, thumb: thumb || null, title: null });
}

// Titles as YouTube shows them (used as the accessible name of each video).
const TITLES = {
  UOip8r3vdKk: "Customer Testimonial: Switching to WeLink Our Honest Review and Experience",
  "6sTeLtvyYFM": "Customer Testimonial: Why We Switched to WeLink",
  "2b01Ds74CNI": "Customer Testimonial: From Cable to WeLink, Our Best Decision Yet!",
  oXd3ysstxTQ: "Customer Testimonial: We Switched to WeLink for Affordable, Fast, and Reliable Internet!",
  FqrSSr8zNd0: "Customer Testimonial: Reliable, Affordable, and Lightning-Fast Internet",
};
for (const v of videos) v.title = TITLES[v.id] || null;

// --- One quote per page that already carries one (kept where it is; listed for reference) ---
const out = {
  note: "Taken from the live welink.com snapshot. Edit here to correct a name or hide an item (set hide: true).",
  leaders,
  quotes,
  videos,
  rotating: ["faster", "better", "less expensive"],
};
fs.mkdirSync(path.join(ROOT, "src/canvas"), { recursive: true });
fs.writeFileSync(path.join(ROOT, "src/canvas/media.json"), JSON.stringify(out, null, 2) + "\n");
console.log(`media.json: ${leaders.length} leaders, ${quotes.length} quotes, ${videos.length} videos`);
