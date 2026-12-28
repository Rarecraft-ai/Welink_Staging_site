// Puts the pages that have no Claire page of their own onto the same template as hers
// (frontend design draft, 20 Dec): the legal agreements and policies, the blog and its articles.
//
// Before, the Proposed view mixed three looks: Claire's pages, the Clean line canvas pages
// (blog, terms, mesh article) and the live snapshot's Webflow pages (privacy, agreements, old
// articles). Here the content is lifted out of the live snapshot and set in the shared header,
// footer, column and type (src/assets/site.css), so every page reads as one site.
//
//   legal    any snapshot page with Webflow's term-richtext block: title, sections, contents list
//   article  /articles/*: title, date, picture, body, then the shared closing call to action
//   blog     /blog: a plain list of the articles, newest first
//
// The header, footer, closing call to action and menu script come from a reference page in
// src/proposed, so a change there carries over here on the next build.

import fs from "node:fs";
import path from "node:path";

const strip = (s) => s.replace(/<[^>]+>/g, "").replace(/\s+/g, " ").trim();
const esc = (s) => s.replace(/&(?!#?\w+;)/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

// The inner HTML of every <div> whose class list contains `cls`, matched by depth.
function divsWithClass(html, cls) {
  const out = [];
  const open = new RegExp(`<div[^>]*class="[^"]*\\b${cls}\\b[^"]*"[^>]*>`, "g");
  let m;
  while ((m = open.exec(html))) {
    let depth = 1, i = m.index + m[0].length;
    const tag = /<(\/?)div\b[^>]*>/g;
    tag.lastIndex = i;
    let t;
    while (depth && (t = tag.exec(html))) depth += t[1] ? -1 : 1;
    if (!t) break;
    out.push(html.slice(i, t.index));
    open.lastIndex = tag.lastIndex;
  }
  return out;
}

const firstMatch = (html, re) => { const m = html.match(re); return m ? m[1] : ""; };

export function makeTemplates(proposedDir, snapshotDir, redirected) {
  const ref = fs.readFileSync(path.join(proposedDir, "about-us.html"), "utf8");
  const header = ref.slice(ref.indexOf('<a href="#main" class="skip"'), ref.indexOf("</header>") + 9)
    .replace(/ aria-current="page"/g, "").replace(/ is-current/g, "");
  const footer = ref.slice(ref.indexOf("<footer"), ref.indexOf("</footer>") + 9);
  const scripts = (ref.slice(ref.indexOf("</footer>") + 9).match(/<script>[\s\S]*?<\/script>/g) || []).join("\n");
  const cta = firstMatch(ref, /(<section class="cta">[\s\S]*?<\/section>)/);
  // The proposed pages carry their own CSS (28 Dec site preview), which styles this header and
  // footer. In the page layer it beats site.css's shared parts; its system layer still wins.
  const refCss = (ref.match(/<style>([\s\S]*?)<\/style>/g) || []).map((s) => s.slice(7, -8)).join("\n");
  // --col: the preview's pages are 1200px wide; site.css sets 1320px in its system layer, so this
  // one rule sits outside the layers to win.
  const refStyle = refCss ? `<style>@layer page{\n${refCss}\n}\n:root{--col:1200px}</style>` : "";

  const page = ({ title, description, bodyClass, main }) => `<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(title)} | WeLink</title>
${description ? `<meta name="description" content="${description}">` : ""}
<link rel="stylesheet" href="/assets/site.css">
${refStyle}
</head><body class="${bodyClass}">
${header}
<main id="main">
${main}
</main>
${footer}
${scripts}
</body></html>
`;

  const crumbs = (items) => `<nav class="crumbs" aria-label="Breadcrumb">` + items.map(([label, href], i) =>
    (href ? `<a href="${href}">${esc(label)}</a>` : `<span aria-current="page">${esc(label)}</span>`) +
    (i < items.length - 1 ? `<span class="sep" aria-hidden="true">/</span>` : "")).join("") + `</nav>`;

  const titleOf = (html) => {
    const h1 = strip(firstMatch(html, /<h1[^>]*>([\s\S]*?)<\/h1>/));
    const t = strip(firstMatch(html, /<title>([\s\S]*?)<\/title>/)).replace(/\s*\|\s*WeLink.*$/i, "");
    const raw = h1 || t;
    // Titles from the live CMS come in Title Case; the brand writes sentence case.
    return raw.replace(/\s+/g, " ").replace(/^(.)(.*)$/, (m, a, b) =>
      a.toUpperCase() + b.replace(/\b(Of|And|To|For|The|In|On|A|An|Or|With|Use|Policy|Terms|Conditions|Agreement|Service|Broadband|Installation|Home|Business|Network|Management|Disclosure|Consent|Program)\b/g, (w) => w.toLowerCase()));
  };
  // The page's own description (either attribute order), else its first paragraph, cut at a word.
  const descOf = (html, body = "") => {
    const d = firstMatch(html, /<meta name="description" content="([^"]*)"/) || firstMatch(html, /<meta content="([^"]*)" name="description"/);
    if (d) return d;
    const p = strip(firstMatch(body, /<p[^>]*>([\s\S]*?)<\/p>/));
    if (p.length < 40) return "";
    const cut = p.length > 155 ? p.slice(0, 152).replace(/\s+\S*$/, "") + "…" : p;
    return cut.replace(/"/g, "&quot;");
  };

  // ---------- legal ----------
  function legal(html, urlPath) {
    const blocks = divsWithClass(html, "term-richtext");
    if (!blocks.length) return null;
    let n = 0;
    const toc = [];
    const body = blocks.join('\n<hr class="doc__break">\n')
      .replace(/<h([234])([^>]*)>([\s\S]*?)<\/h\1>/g, (m, lv, attrs, inner) => {
        const id = `s${++n}`;
        if (strip(inner)) toc.push({ lv: +lv, html: `<li><a href="#${id}">${esc(strip(inner))}</a></li>` });
        return `<h${lv} id="${id}">${inner}</h${lv}>`;
      })
      .replace(/<p>\s*(?:&nbsp;|\u200d)?\s*<\/p>/g, "");
    const title = titleOf(html);
    // The contents list uses the top heading level the document has, if it has at least three of them.
    const top = [2, 3, 4].find((lv) => toc.filter((x) => x.lv === lv).length >= 3);
    const tocItems = top ? toc.filter((x) => x.lv === top).map((x) => x.html) : [];
    const when = firstMatch(strip(body), /Effective date:?\s*([A-Za-z]+ \d{1,2}, \d{4})/i);
    const effective = when ? `Effective date: ${when.charAt(0).toUpperCase()}${when.slice(1).toLowerCase()}` : "";
    const main = `<section class="hero hero--doc" aria-labelledby="h1"><div class="wrap">
  ${crumbs([["Home", "/"], ["Legal", "/terms-of-use"], [title, null]])}
  <h1 id="h1">${esc(title)}</h1>
  ${effective ? `<p class="answer">${esc(effective)}</p>` : ""}
</div></section>
<section class="sec doc"><div class="wrap">${tocItems.length
  ? `<div class="doc__grid"><nav class="doc__toc" aria-label="On this page"><p class="doc__toc-h">On this page</p><ol>${tocItems.join("")}</ol></nav><div class="prose">${body}</div></div>`
  : `<div class="prose">${body}</div>`}</div></section>`;
    return page({ title, description: descOf(html, body), bodyClass: "t-compact t-legal", main });
  }

  // ---------- article ----------
  function article(html, urlPath) {
    const body = divsWithClass(html, "blogtemp-richtext")[0];
    if (!body) return null;
    const title = strip(firstMatch(html, /<h1[^>]*class="blogtemp-title"[^>]*>([\s\S]*?)<\/h1>/)) || titleOf(html);
    const date = strip(firstMatch(html, /class="blogtemp-publish-date">([^<]*)</));
    const img = firstMatch(html, /(<img[^>]*class="blogtemp-thumbnail"[^>]*>)/).replace(/ class="blogtemp-thumbnail"/, ' class="post__img"');
    const main = `<section class="hero hero--doc" aria-labelledby="h1"><div class="wrap wrap--read">
  ${crumbs([["Home", "/"], ["Blog", "/blog"], [title, null]])}
  <h1 id="h1">${esc(title)}</h1>
  ${date ? `<p class="post__meta">Published <time>${esc(date)}</time></p>` : ""}
</div></section>
<article class="sec post"><div class="wrap wrap--read">
  ${img ? `<figure class="post__fig">${img}</figure>` : ""}
  <div class="prose">${body.replace(/<p>\s*(?:&nbsp;|\u200d)?\s*<\/p>/g, "")}</div>
</div></article>
${cta}`;
    return page({ title, description: descOf(html, body), bodyClass: "t-compact t-article", main });
  }

  // ---------- blog index ----------
  function blog() {
    const dir = path.join(snapshotDir, "articles");
    const posts = fs.readdirSync(dir).filter((f) => f.endsWith(".html"))
      .map((f) => {
        const urlPath = `/articles/${f.replace(/\.html$/, "")}`;
        if (redirected.has(urlPath)) return null;
        const html = fs.readFileSync(path.join(dir, f), "utf8");
        const date = strip(firstMatch(html, /class="blogtemp-publish-date">([^<]*)</));
        return { urlPath, title: strip(firstMatch(html, /<h1[^>]*class="blogtemp-title"[^>]*>([\s\S]*?)<\/h1>/)) || titleOf(html), date, t: Date.parse(date) || 0 };
      }).filter(Boolean);
    const own = path.join(proposedDir, "articles");
    if (fs.existsSync(own)) for (const f of fs.readdirSync(own).filter((x) => x.endsWith(".html"))) {
      const urlPath = `/articles/${f.replace(/\.html$/, "")}`;
      if (posts.some((p) => p.urlPath === urlPath)) continue;
      const html = fs.readFileSync(path.join(own, f), "utf8");
      posts.push({ urlPath, title: titleOf(html), date: "", t: Date.now() });
    }
    posts.sort((a, b) => b.t - a.t);
    const list = posts.map((p) => `<li><a href="${p.urlPath}"><span class="posts__title">${esc(p.title)}</span>${p.date ? `<time>${esc(p.date)}</time>` : ""}</a></li>`).join("\n");
    const main = `<section class="hero hero--doc" aria-labelledby="h1"><div class="wrap">
  ${crumbs([["Home", "/"], ["Blog", null]])}
  <h1 id="h1">WeLink blog</h1>
  <p class="answer">Guides and news on home internet, streaming and fixed wireless.</p>
</div></section>
<section class="sec"><div class="wrap"><ol class="posts">${list}</ol></div></section>
${cta}`;
    return page({ title: "WeLink blog", description: "Guides and news on home internet, streaming and fixed wireless from WeLink.", bodyClass: "t-compact t-blog", main });
  }

  // Returns the templated page, or null to leave the page as it is.
  return function template(html, urlPath) {
    if (urlPath === "/blog") return blog();
    if (urlPath.startsWith("/articles/")) return article(html, urlPath);
    if (/term-richtext/.test(html)) return legal(html, urlPath);
    return null;
  };
}
