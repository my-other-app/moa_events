/**
 * The tracking link's code, carried from the page someone landed on to the
 * form they sign up with, and the browser's own id for the referral checks.
 *
 * A link opened from a poster or a story lands on the event page with
 * `?ref=<code>`; the sign-up happens on another route, often days later.
 * Referrals (backend BATCH24_REFERRALS.md) credit the **first** link a
 * person arrived with: the code is kept 30 days in a first-party cookie and
 * a later link never replaces it. The club website's own code (`sref`) is
 * the weaker claim: it is kept only when nothing brought the visitor before,
 * and a real link replaces it.
 *
 * `device_id` is a random id this browser keeps for a year, sent with a
 * registration so the API can refuse a referral from the referrer's own
 * device (it keeps only a hash). Nothing else is kept.
 */
const REF_COOKIE = "moa_ref";
const DEVICE_COOKIE = "moa_did";
const OLD_KEY = "moa.ref";
const CODE = /^[a-z0-9]{4,16}$/i;
const DEVICE = /^[A-Za-z0-9_-]{16,64}$/;
const DAY = 24 * 60 * 60;

function readCookie(name) {
  try {
    const hit = document.cookie.split("; ").find((c) => c.startsWith(`${name}=`));
    return hit ? decodeURIComponent(hit.slice(name.length + 1)) : null;
  } catch {
    return null;
  }
}

function writeCookie(name, value, days) {
  try {
    const secure = typeof location !== "undefined" && location.protocol === "https:" ? "; Secure" : "";
    document.cookie = `${name}=${encodeURIComponent(value)}; Max-Age=${days * DAY}; Path=/; SameSite=Lax${secure}`;
  } catch {
    // Cookies off: the sign-up still works, just uncredited.
  }
}

/** The kept code as `{kind: "ref" | "sref", code}`, or null. */
function kept() {
  const v = readCookie(REF_COOKIE);
  const m = v && /^(r|s)\.([a-z0-9]{4,16})$/.exec(v);
  return m ? { kind: m[1] === "r" ? "ref" : "sref", code: m[2] } : null;
}

export function rememberRef(search = typeof window === "undefined" ? "" : window.location.search) {
  try {
    const params = new URLSearchParams(search);
    const ref = params.get("ref");
    const sref = params.get("sref");
    const now = kept();
    // First touch: a real link is kept unless one is already; the site's own code only when nothing is.
    if (ref && CODE.test(ref) && now?.kind !== "ref") writeCookie(REF_COOKIE, `r.${ref.toLowerCase()}`, 30);
    else if (sref && CODE.test(sref) && !now) writeCookie(REF_COOKIE, `s.${sref.toLowerCase()}`, 30);
  } catch {
    // A malformed address: nothing to keep.
  }
}

export function currentRef() {
  const now = kept();
  if (now) return now.code;
  // A tab that landed before the cookie (the old per-tab keeping).
  try {
    const ref = sessionStorage.getItem(OLD_KEY);
    return ref && CODE.test(ref) ? ref : null;
  } catch {
    return null;
  }
}

/** This browser's random id (made on first use, kept a year), or null where cookies can't be kept. */
export function deviceId() {
  const have = readCookie(DEVICE_COOKIE);
  if (have && DEVICE.test(have)) return have;
  try {
    const bytes = new Uint8Array(16);
    crypto.getRandomValues(bytes);
    const id = Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
    writeCookie(DEVICE_COOKIE, id, 365);
    return readCookie(DEVICE_COOKIE) === id ? id : null;
  } catch {
    return null;
  }
}
