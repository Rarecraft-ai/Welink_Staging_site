// Puts the live welink.com people, customer quotes, customer videos and motion into the
// Clean line pages from Canvas (src/canvas/, see build/import-canvas.mjs).
//
// The data is src/canvas/media.json (see build/extract-media.mjs). Photos and video
// thumbnails stay on WeLink's own CDN; videos load from YouTube only after a click.
//
//   About, Apartments  leadership photos in the empty "Photo" / "Headshot" slots
//   Home               the customer videos, in the design's "Customer stories" fold (the
//                      design already has the quotes as a moving row)
//   Phoenix            the Phoenix customer quote
//   Network homes      the customer videos
//
// Motion respects prefers-reduced-motion. Items in media.json with hide: true are skipped.

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const media = JSON.parse(fs.readFileSync(path.join(ROOT, "src/canvas/media.json"), "utf8"));
const shown = (xs) => (xs || []).filter((x) => !x.hide);

const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const norm = (s) => s.replace(/[‘’]/g, "'").trim().toLowerCase();
const SIGNUP = "https://signup.welink.com";

export const MEDIA_HEAD = `<link rel="stylesheet" href="/assets/canvas-media.css">`;

// Click-to-play: the thumbnail is a normal link to YouTube; with JavaScript it swaps for the
// player (youtube-nocookie) in place. Nothing from YouTube loads before the click.
export const MEDIA_SCRIPT = `<script>
document.addEventListener("click", function (e) {
  var a = e.target.closest && e.target.closest("a.wl-video[data-yt]");
  if (!a) return;
  e.preventDefault();
  var f = document.createElement("iframe");
  f.src = "https://www.youtube-nocookie.com/embed/" + a.getAttribute("data-yt") + "?autoplay=1&rel=0";
  f.title = a.getAttribute("aria-label") || "Customer video";
  f.allow = "autoplay; encrypted-media; picture-in-picture; fullscreen";
  f.allowFullscreen = true;
  f.className = "wl-video__frame";
  a.replaceWith(f);
  f.focus();
});
</script>`;

// ---- Pieces ----------------------------------------------------------------------------

const playIcon = `<svg viewBox="0 0 20 30" width="18" height="26" aria-hidden="true"><path d="M19.3 15 .2 29.1V.9z" fill="currentColor"/></svg>`;

function videoCard(v) {
  const title = v.title || "Customer story";
  const short = title.replace(/^Customer Testimonial:\s*/i, "");
  const thumb = v.thumb || `https://i.ytimg.com/vi/${v.id}/hqdefault.jpg`;
  return `<li class="wl-vcard"><a class="wl-video" href="https://www.youtube.com/watch?v=${esc(v.id)}" data-yt="${esc(v.id)}" aria-label="Play video: ${esc(short)}"><img src="${esc(thumb)}" alt="" loading="lazy" decoding="async"><span class="wl-video__play">${playIcon}</span></a><p class="wl-vcard__eyebrow">Hear their story</p><p class="wl-vcard__title">${esc(short)}</p></li>`;
}
const videoRow = (label) =>
  `<ul class="wl-videos" aria-label="${esc(label)}">${shown(media.videos).map(videoCard).join("")}</ul>`;

// ---- Where each piece goes -------------------------------------------------------------

// Opening tag of the <section> that contains the given heading text.
function sectionStart(html, headingText) {
  const h = html.indexOf(headingText);
  return h < 0 ? -1 : html.lastIndexOf("<section", h);
}

function leadershipPhotos(html) {
  const byName = new Map(shown(media.leaders).map((l) => [norm(l.name), l]));
  return html.replace(
    /<div class="wl-person__photo" data-picture-slot(?:="")?( style="[^"]*")?>(?:Photo|Headshot)<\/div>(<p[^>]*>)([^<]*)/g,
    (m, style, p, name) => {
      const l = byName.get(norm(name));
      if (!l) return m;
      return `<img class="wl-person__photo wl-person__photo--img" src="${esc(l.photo)}" alt="${esc(l.name)}" width="96" height="96" loading="lazy" decoding="async"${style || ""}>${p}${name}`;
    }
  );
}

function phoenixQuote(html) {
  // Tyrel C.'s quote is on the live Phoenix page but is not one of the home page quotes.
  const text =
    "Great company, even better service! It rarely lags, and if it does it’s because they are installing better equipment to serve you better! Love them. I’ve been very happy for almost five years now!";
  return html.replace(
    /<div class="wl-head wl-head--center"><h2 class="wl-h2">What do Phoenix customers say\?<\/h2><p class="wl-answer"><span class="wl-confirm">a quote from a Phoenix customer who agreed to be quoted, WeLink<\/span> (<span class="wl-confirm">a dated star rating[\s\S]*?<\/span>)<\/p><\/div>/,
    (m, rating) =>
      `<div class="wl-head wl-head--center"><h2 class="wl-h2">What do Phoenix customers say?</h2></div><figure class="wl-quote"><span class="wl-quote__mark" aria-hidden="true"></span><blockquote>${esc(text)}</blockquote><figcaption><cite>Tyrel C.</cite></figcaption></figure><p class="wl-small wl-center"><span class="wl-confirm">that Tyrel C. is a Phoenix customer and agreed to be quoted, WeLink</span> ${rating}</p>`
  );
}

export function applyMedia(html, urlPath) {
  if (urlPath === "/about-us" || urlPath === "/apartments") html = leadershipPhotos(html);
  if (urlPath === "/phoenix") html = phoenixQuote(html);
  if (urlPath === "/") {
    // The design's "Customer stories" fold already carries the quotes as a moving row; the
    // customer videos go above it, in the same fold.
    const i = html.indexOf('<div class="wl-stories">');
    if (i > 0) html = html.slice(0, i) + videoRow("Customer videos") + `<p class="wl-small wl-center"><span class="wl-confirm">which customers agreed to be on video, WeLink</span></p>` + html.slice(i);
  }
  if (urlPath === "/network-homes") {
    const i = sectionStart(html, 'id="apply"');
    const section = `<section class="wl-section wl-band"><div class="wl-container wl-stack"><div class="wl-head wl-head--center"><h2 class="wl-h2">Hear from WeLink customers</h2><p class="wl-answer">Neighbors who switched, in their own words.</p></div>${videoRow("Customer videos")}<p class="wl-small wl-center"><span class="wl-confirm">which customers agreed to be on video, WeLink</span></p></div></section>`;
    if (i > 0) html = html.slice(0, i) + section + html.slice(i);
  }
  if (html.includes("data-yt=")) html = html.replace("</body>", `${MEDIA_SCRIPT}\n</body>`);
  return html;
}
