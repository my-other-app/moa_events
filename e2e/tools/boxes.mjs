// Prints the boxes of the selectors on a dev-preview state, to check ±1px geometry against Figma.
// Usage: node e2e/tools/boxes.mjs preview width theme "sel1" "sel2" ...
import { createRequire } from "node:module";
import { readdirSync, readFileSync } from "node:fs";
import { homedir } from "node:os";
const require = createRequire(process.env.PW_CORE || `${homedir()}/development/projects/moa_web_wt/clubs-redesign/node_modules/`);
const { chromium } = require("playwright-core");
const cache = `${homedir()}/Library/Caches/ms-playwright`;
const shell = readdirSync(cache).filter((d) => d.startsWith("chromium_headless_shell")).sort().pop();
const [preview, width, theme, ...sels] = process.argv.slice(2);
const browser = await chromium.launch({ executablePath: `${cache}/${shell}/chrome-headless-shell-mac-arm64/chrome-headless-shell` });
try {
  const ctx = await browser.newContext({ timezoneId: "Asia/Kolkata", viewport: { width: +width, height: 900 }, colorScheme: theme, reducedMotion: "reduce" });
  const page = await ctx.newPage();
  await page.clock.setFixedTime(new Date(process.env.PX_NOW || "2026-12-14T09:00:00+05:30"));
  // The browser's own API calls get what capture.mjs gives them (api-stubs.json), else nothing.
  const stubs = JSON.parse(readFileSync(new URL("./api-stubs.json", import.meta.url), "utf8"));
  await page.route(/api\.myotherapp\.in|\/api\/v1\/|\/api\/near/, (r) => {
    const hit = (stubs[preview.split("?")[0]] || []).find((x) => r.request().url().includes(x.match));
    return hit ? r.fulfill({ status: hit.status || 200, contentType: "application/json", body: JSON.stringify(hit.json) }) : r.abort();
  });
  await page.addInitScript((t) => localStorage.setItem("moa.theme", t), theme);
  await page.goto(`${process.env.PX_BASE || "http://localhost:3005"}/dev-preview/${preview}`, { waitUntil: "networkidle" });
  await page.evaluate(() => document.fonts.ready);
  // PX_WAIT (ms): settle first (W11.3's code is checked 1.5s after it is typed in for them).
  if (process.env.PX_WAIT) await page.waitForTimeout(+process.env.PX_WAIT);
  for (const s of sels) {
    const r = await page.evaluate((s) => [...document.querySelectorAll(s)].slice(0, 6).map((e) => { const b = e.getBoundingClientRect(); const c = getComputedStyle(e); return `${Math.round(b.x*10)/10},${Math.round((b.y+scrollY)*10)/10} ${Math.round(b.width*10)/10}x${Math.round(b.height*10)/10} ${c.fontSize}/${c.lineHeight}`; }), s);
    console.log(s, "=>", r.join(" | "));
  }
} finally { await browser.close(); }
