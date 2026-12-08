// Local preview with auto-rebuild and auto-reload.
//
//   node build/dev.mjs            -> http://localhost:3000
//   PORT=4000 node build/dev.mjs  -> another port
//
// Builds the site, serves site/ with clean URLs (like Netlify: /about-us -> about-us.html),
// watches src/, build/ and agentic/schema/, rebuilds on any change and reloads open pages.
// Netlify is only needed when you want to share the site.

import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const SITE = path.join(ROOT, "site");
const PORT = Number(process.env.PORT) || 3000;
const WATCH = ["src", "build", "agentic/schema"];

const TYPES = {
  ".html": "text/html; charset=utf-8", ".css": "text/css", ".js": "text/javascript",
  ".svg": "image/svg+xml", ".jpg": "image/jpeg", ".jpeg": "image/jpeg", ".png": "image/png",
  ".webp": "image/webp", ".avif": "image/avif", ".txt": "text/plain", ".json": "application/json",
};

// Tells open pages to reload after a rebuild (server-sent events).
const RELOAD = `<script>new EventSource("/__reload").onmessage = () => location.reload();</script>`;
const clients = new Set();

function build() {
  const t = Date.now();
  const r = spawnSync(process.execPath, [path.join(ROOT, "build/build.mjs")], { cwd: ROOT, encoding: "utf8", env: process.env });
  if (r.status === 0) {
    console.log(`rebuilt in ${Date.now() - t} ms: ${r.stdout.trim()}`);
    for (const res of clients) res.write("data: reload\n\n");
  } else {
    console.error(`build failed:\n${r.stderr || r.stdout}`);
  }
}

function resolve(urlPath) {
  let p = decodeURIComponent(urlPath.split("?")[0].split("#")[0]);
  if (p.length > 1 && p.endsWith("/")) p = p.slice(0, -1);
  const candidates = p === "/" ? ["index.html"] : [p.slice(1), `${p.slice(1)}.html`, `${p.slice(1)}/index.html`];
  for (const c of candidates) {
    const f = path.join(SITE, c);
    if (f.startsWith(SITE) && fs.existsSync(f) && fs.statSync(f).isFile()) return f;
  }
  return null;
}

http
  .createServer((req, res) => {
    if (req.url === "/__reload") {
      res.writeHead(200, { "content-type": "text/event-stream", "cache-control": "no-cache", connection: "keep-alive" });
      res.write("\n");
      clients.add(res);
      req.on("close", () => clients.delete(res));
      return;
    }
    // Same 301s Netlify applies (site/_redirects, built from agentic/redirects.csv).
    const pathOnly = req.url.split("?")[0].replace(/\/$/, "") || "/";
    const rules = fs.existsSync(path.join(SITE, "_redirects")) ? fs.readFileSync(path.join(SITE, "_redirects"), "utf8") : "";
    const hit = rules.split("\n").map((l) => l.trim().split(/\s+/)).find(([from]) => from === pathOnly);
    if (hit) {
      res.writeHead(301, { location: hit[1] });
      return res.end();
    }
    const file = resolve(req.url);
    if (!file) {
      res.writeHead(404, { "content-type": "text/plain" });
      return res.end(`404: ${req.url} is not on the review site`);
    }
    const type = TYPES[path.extname(file).toLowerCase()] || "application/octet-stream";
    res.writeHead(200, { "content-type": type, "cache-control": "no-store" });
    if (type.startsWith("text/html")) return res.end(fs.readFileSync(file, "utf8").replace("</body>", `${RELOAD}</body>`));
    fs.createReadStream(file).pipe(res);
  })
  .listen(PORT, "127.0.0.1", () => console.log(`WeLink review site: http://localhost:${PORT}  (Ctrl+C to stop)`));

build();

let timer = null;
for (const dir of WATCH) {
  fs.watch(path.join(ROOT, dir), { recursive: true }, (event, name) => {
    if (!name || name.endsWith("~")) return;
    clearTimeout(timer);
    timer = setTimeout(() => { console.log(`changed: ${dir}/${name}`); build(); }, 200);
  });
}
