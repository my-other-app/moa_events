// The ticket's offline promise, in a real browser: open /tickets/GH-0412 once (the API stubbed), then with no
// network reload it. Needs the dev server started with NEXT_PUBLIC_TICKET_SW=1 (src/utils/ticketoffline.js).
// Usage: node e2e/tools/offline.mjs
import { createRequire } from "node:module";
import { readFileSync, readdirSync } from "node:fs";
import { homedir } from "node:os";
const require = createRequire(process.env.PW_CORE || `${homedir()}/development/projects/moa_web_wt/clubs-redesign/node_modules/`);
const { chromium } = require("playwright-core");
const base = process.env.PX_BASE || "http://localhost:3005";
const cache = `${homedir()}/Library/Caches/ms-playwright`;
const shell = readdirSync(cache).filter((d) => d.startsWith("chromium_headless_shell")).sort().pop();
const exe = `${cache}/${shell}/chrome-headless-shell-mac-arm64/chrome-headless-shell`;
const stubs = JSON.parse(readFileSync(new URL("./api-stubs.json", import.meta.url), "utf8"))["w12-1"];
const browser = await chromium.launch({ executablePath: exe });
const context = await browser.newContext({ viewport: { width: 390, height: 842 } });
await context.route(/\/api\//, (r) => {
  const hit = stubs.find((x) => r.request().url().includes(x.match));
  return hit ? r.fulfill({ status: hit.status || 200, contentType: "application/json", body: JSON.stringify(hit.json) }) : r.abort();
});
const page = await context.newPage();
const url = `${base}/tickets/GH-0412`;
const say = (k, v) => console.log(`${k}: ${v}`);
try {
  await page.goto(url, { waitUntil: "networkidle", timeout: 120000 });
  await page.evaluate(() => navigator.serviceWorker.ready.then(() => true));
  // Now the worker controls the page: this load is the one it keeps.
  await page.reload({ waitUntil: "networkidle" });
  say("online heading", await page.locator("h1").first().innerText());
  say("controlled", await page.evaluate(() => Boolean(navigator.serviceWorker.controller)));
  say("kept in storage", await page.evaluate(() => Boolean(localStorage.getItem("moa.ticket.offline.GH-0412"))));
  say("page cache", JSON.stringify(await page.evaluate(async () => (await caches.has("moa-tickets-v1")) && (await (await caches.open("moa-tickets-v1")).keys()).map((r) => new URL(r.url).pathname).filter((p) => p.startsWith("/tickets")))));
  const failed = (globalThis.__failed = []);
  page.on("requestfailed", (r) => failed.push(new URL(r.url()).pathname));
  page.on("console", (m) => m.type() === "error" && failed.push("console: " + m.text().slice(0, 160)));
  context.on("requestfailed", (r) => failed.push("ctx " + new URL(r.url()).pathname + new URL(r.url()).search.slice(0, 30)));
  // No network at all: the stub goes too, so the API fails as it would at the door.
  await context.unrouteAll();
  await context.route(/\/api\//, (r) => r.abort("internetdisconnected"));
  await context.setOffline(true);
  await page.reload({ waitUntil: "load", timeout: 60000 });
  await page.waitForSelector("h1, .ticket-problem", { timeout: 15000 });
  say("offline heading", await page.locator("h1").first().innerText());
  say("offline note", (await page.locator(".tk-offline").count()) ? await page.locator(".tk-offline").innerText() : "none");
  say("QR drawn", (await page.locator("canvas").count()) > 0);
} catch (e) {
  say("FAIL", e.message.split("\n")[0]);
  say("failed", JSON.stringify(globalThis.__failed || []));
  say("hydrated", await page.evaluate(() => Object.keys(document.querySelector(".tk") || {}).some((k) => k.startsWith("__reactFiber"))));
  say("scripts", JSON.stringify(await page.evaluate(() => performance.getEntriesByType("resource").filter((e) => e.initiatorType === "script").map((e) => [new URL(e.name).pathname.slice(-40), e.responseStatus, Math.round(e.duration)]).slice(0, 12))));
  say("main", (await page.locator("main, #main, .dc-page").first().innerHTML().catch(() => "")).replace(/<footer[\s\S]*/, "").slice(-700));
  say("body", (await page.locator("body").innerText().catch(() => "")).slice(0, 300).replace(/\n/g, " | "));
  say("cache", JSON.stringify(await page.evaluate(async () => (await (await caches.open("moa-tickets-v1")).keys()).length).catch(() => "?")));
} finally {
  await browser.close();
}
