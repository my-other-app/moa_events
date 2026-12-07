/*
 * The site's light and dark themes (Figma W0.1: the moon in the header, the
 * "Dark mode" switch in the phone menu). The choice is kept in this browser
 * (localStorage) and put on <html data-theme> before the first paint by the
 * little script the root layout inlines (THEME_SCRIPT), so a dark page never
 * flashes white. Light unless the person picked dark: most pages are not
 * redesigned yet, and only the ones that are (a [data-dark] root inside the
 * page) take the dark colours; the others stay light and hide the switch
 * (discover.css, "themes").
 */
export const THEME_KEY = "moa.theme";
export const THEMES = ["light", "dark"];

const safe = (v) => (THEMES.includes(v) ? v : "light");

/** The theme this browser picked; "light" when none, or storage is blocked. */
export function storedTheme() {
  try {
    return safe(window.localStorage.getItem(THEME_KEY));
  } catch {
    return "light";
  }
}

/** The theme on the page now (what the inline script or the switch set). */
export function currentTheme() {
  if (typeof document === "undefined") return "light";
  return safe(document.documentElement.dataset.theme);
}

/** Puts `theme` on the page and keeps it for next time. */
export function applyTheme(theme) {
  const t = safe(theme);
  document.documentElement.dataset.theme = t;
  document.documentElement.style.colorScheme = t;
  try {
    window.localStorage.setItem(THEME_KEY, t);
  } catch {
    // Private windows may refuse: the page still switches.
  }
  return t;
}

/** Inlined in <head>: the kept theme, before anything is drawn. */
export const THEME_SCRIPT = `(function(){try{var t=localStorage.getItem(${JSON.stringify(THEME_KEY)});if(t==="dark"){var d=document.documentElement;d.dataset.theme="dark";d.style.colorScheme="dark";}}catch(e){}})();`;
