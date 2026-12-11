// Captures dev-preview states with chrome-headless-shell (one browser, reused).
// Usage: node e2e/tools/capture.mjs OUTDIR name:preview:width[:theme] ...
// theme defaults to both. Needs the dev server on PX_BASE (http://localhost:3005).
import { createRequire } from "node:module";
import { existsSync, readFileSync, readdirSync } from "node:fs";
const refs = new URL("../figma-refs", import.meta.url).pathname;
import { homedir } from "node:os";
const require = createRequire(process.env.PW_CORE || `${homedir()}/development/projects/moa_web_wt/clubs-redesign/node_modules/`);
const { chromium } = require("playwright-core");
const base = process.env.PX_BASE || "http://localhost:3005";
const now = process.env.PX_NOW || "2026-12-14T09:00:00+05:30";
// A frame drawn at another time of Figma's day: the browser's clock for that preview (the server's stays on PX_NOW).
const clocks = { "w10-06": "2026-12-14T15:00:00+05:30" };
// A field the frame draws focused (its dark border and halo).
const focus = { "w11-2": "#rg-f-q_build", "w12-3": ".tf-field:nth-child(2) input" };
// A state whose page settles after a timed check (W11.3: the link's discount code is checked 0.9 s in).
const settle = { "w11-3": 1500 };
// A state reached by pressing a button (W11.4: the Pay step's button, then Razorpay says the try failed and closes).
const click = { "w11-4": ".rg-go" };
// Razorpay's checkout, as a stand-in: the try fails (payment.failed), then the window closes (W11.4).
const RAZORPAY_FAILS = `window.Razorpay=function(o){var h={};this.on=function(e,f){h[e]=f};this.open=function(){setTimeout(function(){h["payment.failed"]&&h["payment.failed"]({error:{code:"BAD_REQUEST_ERROR",reason:"payment_failed",source:"customer",step:"payment_authorization"}});o.modal&&o.modal.ondismiss&&o.modal.ondismiss()},50)}};`;
const cache = `${homedir()}/Library/Caches/ms-playwright`;
const shell = readdirSync(cache).filter((d) => d.startsWith("chromium_headless_shell")).sort().pop();
const exe = `${cache}/${shell}/chrome-headless-shell-mac-arm64/chrome-headless-shell`;
const [out, ...jobs] = process.argv.slice(2);
// What the browser's own API calls get, per preview (e2e/tools/api-stubs.json); anything else is cut off.
const stubs = JSON.parse(readFileSync(new URL("./api-stubs.json", import.meta.url), "utf8"));
const browser = await chromium.launch({ executablePath: exe, args: ["--font-render-hinting=none", "--hide-scrollbars"] });
try {
  for (const job of jobs) {
    // A preview may carry its own address ("w11-3?step=pay&…"): the stubs and the maps below go by its name.
    const [name, address, width, only] = job.split(":");
    const preview = address.split("?")[0];
    for (const theme of only ? [only] : ["light", "dark"]) {
      const ctx = await browser.newContext({ timezoneId: "Asia/Kolkata", viewport: { width: +width, height: +width < 600 ? 842 : 900 }, deviceScaleFactor: 1, colorScheme: theme, reducedMotion: "reduce" });
      const page = await ctx.newPage();
      await page.clock.setFixedTime(new Date(clocks[preview] || now));
      // The live API is not part of a fixture: the browser's own calls (near you, suggestions…) get nothing.
      await page.route(/api\.myotherapp\.in|\/api\/v1\/|\/api\/near/, (r) => {
        const hit = (stubs[preview] || []).find((x) => r.request().url().includes(x.match));
        return hit ? r.fulfill({ status: hit.status || 200, contentType: "application/json", body: JSON.stringify(hit.json) }) : r.abort();
      });
      // The venue map is Figma's "Map Placeholder": serve the embed as an empty page so the frame shows its own fill.
      await page.route(/google\.com\/maps/, (r) => r.fulfill({ contentType: "text/html", body: "<html><body style='margin:0;background:transparent'></body></html>" }));
      // Figma draws the Poster component at the band's own size on a phone/tablet (the site crops a real poster, Q5):
      // the fixture's 4:5 art is swapped for that band art, cut from the frame, at these widths.
      // A state with its own poster art (W10.02, .04, .08, .09) has band-<state>-<width>-<theme>.png; the rest use W10.01's.
      const own = new URL(`../../public/dev-preview/band-${name}-${width}-${theme}.png`, import.meta.url).pathname;
      const band = existsSync(own) ? own : new URL(`../../public/dev-preview/band-${width}-${theme}.png`, import.meta.url).pathname;
      if (existsSync(band)) await page.route(/poster-lime-45\.svg/, (r) => r.fulfill({ contentType: "image/png", body: readFileSync(band) }));
      if (click[preview]) await page.route(/checkout\.razorpay\.com/, (r) => r.fulfill({ contentType: "application/javascript", body: RAZORPAY_FAILS }));
      await page.addInitScript((t) => localStorage.setItem("moa.theme", t), theme);
      await page.goto(`${base}/dev-preview/${address}`, { waitUntil: "networkidle", timeout: 120000 });
      await page.evaluate(() => document.fonts.ready);
      await page.addStyleTag({ content: "nextjs-portal{display:none!important} *{caret-color:transparent!important}" });
      if (settle[preview]) await page.waitForTimeout(settle[preview]);
      if (click[preview]) {
        await page.click(click[preview]);
        await page.waitForTimeout(1500);
        await page.evaluate(() => (document.activeElement?.blur(), window.scrollTo(0, 0)));
      }
      if (focus[preview]) await page.evaluate((sel) => (document.querySelector(sel)?.focus({ preventScroll: true }), window.scrollTo(0, 0)), focus[preview]);
      // QUALITY_BAR_PIXEL §5: a page shorter than its frame is drawn in a window as tall as the frame, so its
      // min-height:100vh layout puts the footer at the frame's bottom as Figma does; anything still short is padded
      // with the page's own background.
      const ref = `${refs}/${name}-${width}-${theme}.png`;
      if (existsSync(ref)) {
        const h = readFileSync(ref).readUInt32BE(20);
        if ((await page.evaluate(() => document.documentElement.scrollHeight)) < h) {
          await page.setViewportSize({ width: +width, height: h });
          await page.waitForTimeout(200);
        }
        await page.evaluate((h) => {
          const short = h - document.documentElement.scrollHeight;
          if (short <= 0) return;
          const pad = document.createElement("div");
          const page = document.querySelector(".dc-page") || document.body;
          pad.style.cssText = `height:${short}px;background:${getComputedStyle(page).backgroundColor}`;
          page.appendChild(pad);
        }, h);
      }
      await page.waitForTimeout(300);
      await page.screenshot({ path: `${out}/${name}-${width}-${theme}.png`, fullPage: true });
      // A second shot with whatever is fixed to the window hidden (the phone's register bar): pixel_compare cuts rows
      // out of this one, then lays the bar back from the first (keep: in pixel_masks.txt), so nothing under it is lost.
      const fixed = await page.evaluate(() => {
        const els = [...document.querySelectorAll("body *")].filter((e) => getComputedStyle(e).position === "fixed" && e.getBoundingClientRect().height > 0);
        els.forEach((e) => e.setAttribute("data-px-fixed", ""));
        return els.length;
      });
      if (fixed) {
        await page.addStyleTag({ content: "[data-px-fixed]{visibility:hidden!important;box-shadow:none!important}" });
        await page.waitForTimeout(100);
        await page.screenshot({ path: `${out}/${name}-${width}-${theme}.nofixed.png`, fullPage: true });
      }
      await ctx.close();
      console.log("shot", name, width, theme);
    }
  }
} finally {
  await browser.close();
}
