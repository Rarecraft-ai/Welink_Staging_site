// Renders build/og/card.html to src/assets/og/welink-og.png (1200x630) with headless Edge or Chrome.
// Usage: node build/og/render.mjs
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const out = path.join(ROOT, "src/assets/og/welink-og.png");
const browsers = [
  "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe",
  "C:/Program Files/Google/Chrome/Application/chrome.exe",
  "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
  "google-chrome",
];
const exe = browsers.find((b) => !b.includes("/") || fs.existsSync(b));
fs.mkdirSync(path.dirname(out), { recursive: true });
const r = spawnSync(exe, ["--headless=new", "--disable-gpu", "--hide-scrollbars", "--window-size=1200,630",
  "--virtual-time-budget=5000", `--screenshot=${out}`, pathToFileURL(path.join(ROOT, "build/og/card.html")).href], { encoding: "utf8" });
if (!fs.existsSync(out)) { console.error(r.stderr || "render failed"); process.exit(1); }
console.log("wrote", path.relative(ROOT, out));
