/*
 * The ticket page's offline cache (owner, 11 Dec: "Works offline" must be true). Scope /tickets/ only.
 *
 * - A ticket page (/tickets/{id}): network first; the page as last loaded is kept, keyed by its path alone (an
 *   emailed link's ?s= is never part of a key), and served when there is no network. The page carries no
 *   personal data: the ticket itself is read in the browser and kept by the page (utils/ticketoffline.js).
 * - The site's own build files (/_next/static/, content-hashed) and fonts: cache first, so the page can start.
 * - Nothing else, and never the API: no one's ticket data ever goes in this cache.
 *
 * Signing out deletes the cache (utils/ticketoffline.js clearOfflineTickets).
 */
const CACHE = "moa-tickets-v1";
const TICKET_PAGE = /^\/tickets\/(?!cancel$|transfer$)[A-Za-z0-9_-]{1,64}$/;
const STATIC = /^\/(_next\/static\/|fonts\/)/;

self.addEventListener("install", () => self.skipWaiting());

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => k.startsWith("moa-tickets-") && k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

async function ticketPage(request, path) {
  const cache = await caches.open(CACHE);
  try {
    const response = await fetch(request);
    if (response.ok && response.type === "basic") await cache.put(path, response.clone());
    return response;
  } catch (error) {
    const kept = await cache.match(path);
    if (kept) return kept;
    throw error;
  }
}

async function buildFile(request) {
  const cache = await caches.open(CACHE);
  const kept = await cache.match(request);
  if (kept) return kept;
  const response = await fetch(request);
  if (response.ok && response.type === "basic") await cache.put(request, response.clone());
  return response;
}

self.addEventListener("fetch", (event) => {
  const request = event.request;
  if (request.method !== "GET") return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;
  if (request.mode === "navigate") {
    if (TICKET_PAGE.test(url.pathname)) event.respondWith(ticketPage(request, url.pathname));
    return;
  }
  if (STATIC.test(url.pathname)) event.respondWith(buildFile(request));
});
