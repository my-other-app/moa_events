// Prints the boxes of the selectors on a dev-preview state, to check ±1px geometry against Figma.
// Usage: node e2e/tools/boxes.mjs preview width theme "sel1" "sel2" ...
import { createRequire } from "node:module";
import { readdirSync } from "node:fs";
import { homedir } from "node:os";
const require = createRequire(process.env.PW_CORE || `${homedir()}/development/projects/moa_web_wt/clubs-redesign/node_modules/`);
const { chromium } = require("playwright-core");
const cache = `${homedir()}/Library/Caches/ms-playwright`;
const shell = readdirSync(cache).filter((d) => d.startsWith("chromium_headless_shell")).sort().pop();
const [preview, width, theme, ...sels] = process.argv.slice(2);
const browser = await chromium.launch({ executablePath: `${cache}/${shell}/chrome-headless-shell-mac-arm64/chrome-headless-shell` });
try {
  const ctx = await browser.newContext({ viewport: { width: +width, height: 900 }, colorScheme: theme, reducedMotion: "reduce" });
  const page = await ctx.newPage();
  await page.clock.setFixedTime(new Date(process.env.PX_NOW || "2026-12-14T09:00:00+05:30"));
  await page.addInitScript((t) => localStorage.setItem("moa.theme", t), theme);
  await page.goto(`${process.env.PX_BASE || "http://localhost:3005"}/dev-preview/${preview}`, { waitUntil: "networkidle" });
  await page.evaluate(() => document.fonts.ready);
  for (const s of sels) {
    const r = await page.evaluate((s) => [...document.querySelectorAll(s)].slice(0, 6).map((e) => { const b = e.getBoundingClientRect(); const c = getComputedStyle(e); return `${Math.round(b.x*10)/10},${Math.round((b.y+scrollY)*10)/10} ${Math.round(b.width*10)/10}x${Math.round(b.height*10)/10} ${c.fontSize}/${c.lineHeight}`; }), s);
    console.log(s, "=>", r.join(" | "));
  }
} finally { await browser.close(); }
