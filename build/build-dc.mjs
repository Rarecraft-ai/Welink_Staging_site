// Builds the review site from the Claude Design files.
//
//   staging/*.dc.html  ->  site/<path>.html   (served with clean URLs by Vercel)
//
// What it does to each page:
//   - inlines <dc-import> components (Header, Footer, Faq, CityBody) with their props
//   - runs each file's renderVals() and expands <sc-for>, <sc-if> and {{...}}
//   - rewrites links between .dc.html files to the real welink.com paths
//   - sets title/description (live values unless build/pages-dc.json overrides them),
//     a canonical to www.welink.com, and embeds the JSON-LD from agentic/schema/
//   - marks everything noindex: this is a review copy of a real company's site
//
// Usage: node build/build.mjs        (no dependencies)

import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const SRC = path.join(ROOT, "staging");
const OUT = path.join(ROOT, "site");
const PROD = "https://www.welink.com";

const config = JSON.parse(fs.readFileSync(path.join(ROOT, "build/pages-dc.json"), "utf8"));
const live = loadLiveMeta();

// ---------- parsing ----------

function between(src, open, close) {
  const i = src.indexOf(open);
  if (i < 0) return null;
  const j = src.indexOf(close, i + open.length);
  return j < 0 ? null : src.slice(i + open.length, j);
}

function parseDc(name) {
  const file = path.join(SRC, `${name}.dc.html`);
  const src = fs.readFileSync(file, "utf8");
  let body = between(src, "<x-dc>", "</x-dc>");
  if (body == null) throw new Error(`${name}: no <x-dc> root`);
  const helmet = between(body, "<helmet>", "</helmet>") ?? "";
  body = body.replace(/<helmet>[\s\S]*?<\/helmet>/, "");
  const scriptMatch = src.match(/<script type="text\/x-dc"[^>]*>([\s\S]*?)<\/script>/);
  return { name, helmet: helmet.trim(), body, script: scriptMatch ? scriptMatch[1] : null };
}

function renderVals(dc, props) {
  if (!dc.script) return {};
  const sandbox = { props, result: null };
  vm.createContext(sandbox);
  vm.runInContext(
    `class DCLogic { constructor(p) { this.props = p; } }\n${dc.script}\nresult = new Component(props).renderVals();`,
    sandbox,
    { timeout: 1000, filename: `${dc.name}.dc.html` }
  );
  return sandbox.result ?? {};
}

// ---------- templating ----------

const esc = (v) =>
  String(v).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

function lookup(expr, scope) {
  expr = expr.trim();
  if (expr === "true") return true;
  if (expr === "false") return false;
  let v = scope;
  for (const part of expr.split(".")) {
    if (v == null) return undefined;
    v = v[part];
  }
  return v;
}

// Find the end of the element that opens at `start`, counting nested tags of the same name.
function matchClose(html, tag, start) {
  const re = new RegExp(`<${tag}[\\s>]|</${tag}>`, "g");
  re.lastIndex = start + 1;
  let depth = 1, m;
  while ((m = re.exec(html))) {
    depth += m[0].startsWith("</") ? -1 : 1;
    if (depth === 0) return { innerEnd: m.index, end: m.index + m[0].length };
  }
  throw new Error(`unclosed <${tag}>`);
}

function attrs(tagText) {
  const out = {};
  for (const m of tagText.matchAll(/([\w-]+)="([^"]*)"/g)) out[m[1]] = m[2];
  return out;
}

function expand(html, scope, ctx) {
  let out = "";
  let pos = 0;
  const re = /<(sc-for|sc-if|dc-import)[\s>]/g;
  let m;
  while ((m = re.exec(html))) {
    const tag = m[1];
    const openEnd = html.indexOf(">", m.index) + 1;
    const a = attrs(html.slice(m.index, openEnd));
    const { innerEnd, end } = matchClose(html, tag, m.index);
    const inner = html.slice(openEnd, innerEnd);
    out += html.slice(pos, m.index);

    if (tag === "sc-for") {
      const list = lookup(a.list.replace(/^\{\{|\}\}$/g, ""), scope) ?? [];
      for (const item of list) out += expand(inner, { ...scope, [a.as]: item }, ctx);
    } else if (tag === "sc-if") {
      if (lookup(a.value.replace(/^\{\{|\}\}$/g, ""), scope)) out += expand(inner, scope, ctx);
    } else {
      out += renderComponent(a, ctx);
    }
    pos = end;
    re.lastIndex = end;
  }
  out += html.slice(pos);
  return out.replace(/\{\{([^}]+)\}\}/g, (_, e) => {
    const v = lookup(e, scope);
    if (v === undefined) ctx.warnings.push(`{{${e.trim()}}} is undefined`);
    return v == null ? "" : esc(v);
  });
}

const componentCache = new Map();
function renderComponent(a, ctx) {
  const name = a.name;
  if (!componentCache.has(name)) componentCache.set(name, parseDc(name));
  const dc = componentCache.get(name);
  const props = {};
  for (const [k, v] of Object.entries(a)) {
    if (k === "name" || k.startsWith("hint-")) continue;
    props[k.replace(/-([a-z])/g, (_, c) => c.toUpperCase())] = v;
  }
  if (dc.helmet) ctx.helmets.add(dc.helmet);
  return expand(dc.body, renderVals(dc, props), ctx);
}

// ---------- page assembly ----------

function loadLiveMeta() {
  const f = path.join(ROOT, "audit/raw/pages.json");
  if (!fs.existsSync(f)) return {};
  const map = {};
  for (const r of JSON.parse(fs.readFileSync(f, "utf8"))) {
    const p = new URL(r.url).pathname.replace(/\/$/, "") || "/";
    map[p] = { title: r.title, description: r.description };
  }
  return map;
}

const routes = Object.fromEntries(Object.entries(config.pages).map(([k, v]) => [`${k}.dc.html`, v.path]));

function rewriteLinks(html) {
  return html.replace(/href="([A-Za-z]+\.dc\.html)(#[^"]*)?"/g, (all, file, hash = "") =>
    routes[file] ? `href="${routes[file]}${hash}"` : all
  );
}

function schemaFor(name) {
  if (!name) return "";
  const f = path.join(ROOT, "agentic/schema", `${name}.html`);
  return fs.existsSync(f) ? fs.readFileSync(f, "utf8").trim() : "";
}

function buildPage(name, page) {
  const ctx = { helmets: new Set(), warnings: [] };
  const dc = parseDc(name);
  if (dc.helmet) ctx.helmets.add(dc.helmet);
  const body = rewriteLinks(expand(dc.body, renderVals(dc, {}), ctx));

  const meta = live[page.path] ?? {};
  const title = page.title || meta.title || name;
  const description = page.description ?? meta.description ?? "";
  const canonical = PROD + (page.path === "/" ? "/" : page.path);

  const head = [
    `<meta charset="utf-8">`,
    `<meta name="viewport" content="width=device-width, initial-scale=1">`,
    `<title>${esc(title)}</title>`,
    description ? `<meta name="description" content="${esc(description)}">` : "",
    `<meta name="robots" content="noindex, nofollow">`,
    `<link rel="canonical" href="${canonical}">`,
    ...ctx.helmets,
    schemaFor("sitewide"),
    schemaFor(page.schema),
  ].filter(Boolean).join("\n");

  const html = `<!doctype html>\n<html lang="en">\n<head>\n${head}\n</head>\n<body>\n${body.trim()}\n</body>\n</html>\n`;
  const outFile = page.path === "/" ? "index.html" : `${page.path.slice(1)}.html`;
  fs.mkdirSync(path.dirname(path.join(OUT, outFile)), { recursive: true });
  fs.writeFileSync(path.join(OUT, outFile), html);
  return { outFile, warnings: ctx.warnings };
}

// ---------- main ----------

fs.rmSync(OUT, { recursive: true, force: true });
fs.mkdirSync(OUT, { recursive: true });

const known = new Set([...config.components, ...Object.keys(config.pages)]);
for (const f of fs.readdirSync(SRC).filter((f) => f.endsWith(".dc.html"))) {
  const n = f.replace(".dc.html", "");
  if (!known.has(n)) console.warn(`! ${f} is not in build/pages-dc.json, so it was skipped. Add it with its URL.`);
}

let failed = 0;
for (const [name, page] of Object.entries(config.pages)) {
  try {
    const { outFile, warnings } = buildPage(name, page);
    console.log(`ok  ${page.path.padEnd(38)} <- ${name}.dc.html`);
    for (const w of new Set(warnings)) console.warn(`    ! ${w}`);
  } catch (e) {
    failed++;
    console.error(`ERR ${name}: ${e.message}`);
  }
}

// Review copy: keep every crawler out.
fs.writeFileSync(path.join(OUT, "robots.txt"), "User-agent: *\nDisallow: /\n");

if (failed) process.exit(1);
