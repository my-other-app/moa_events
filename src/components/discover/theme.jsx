"use client";

import { useEffect, useState } from "react";
import { applyTheme, currentTheme } from "@/utils/theme";

/*
 * The theme controls (Figma W0.1): a moon (or sun) button in the desk
 * header, a "Dark mode" switch in the phone menu. Both read the theme the
 * head script put on <html> after the first render, so the server's HTML
 * and the browser's first render agree (light), then follow the page.
 */
function useTheme() {
  const [theme, setTheme] = useState("light");
  useEffect(() => {
    setTheme(currentTheme());
  }, []);
  const set = (t) => setTheme(applyTheme(t));
  return [theme, set];
}

function Moon() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true" focusable="false">
      <path fill="currentColor" d="M20.5 14.6A8.5 8.5 0 0 1 9.4 3.5a.6.6 0 0 0-.8-.7A9.5 9.5 0 1 0 21.2 15.4a.6.6 0 0 0-.7-.8z" />
    </svg>
  );
}

function Sun() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true" focusable="false">
      <circle cx="12" cy="12" r="4.5" fill="currentColor" />
      <g stroke="currentColor" strokeWidth="2" strokeLinecap="round">
        <path d="M12 2.5v2M12 19.5v2M2.5 12h2M19.5 12h2M5.3 5.3l1.4 1.4M17.3 17.3l1.4 1.4M5.3 18.7l1.4-1.4M17.3 6.7l1.4-1.4" />
      </g>
    </svg>
  );
}

/** The header's square button: a moon in light, a sun in dark. */
export function ThemeButton({ className = "" }) {
  const [theme, set] = useTheme();
  const dark = theme === "dark";
  return (
    <button
      type="button"
      className={`dc-theme ${className}`.trim()}
      aria-label={dark ? "Use light mode" : "Use dark mode"}
      aria-pressed={dark}
      onClick={() => set(dark ? "light" : "dark")}
    >
      {dark ? <Sun /> : <Moon />}
    </button>
  );
}

/** The phone menu's row: "Dark mode" and a switch. */
export function ThemeSwitch() {
  const [theme, set] = useTheme();
  const dark = theme === "dark";
  return (
    <label className="dc-theme-row dc-theme">
      <span>Dark mode</span>
      <input type="checkbox" role="switch" className="dc-switch" checked={dark} onChange={(e) => set(e.target.checked ? "dark" : "light")} />
    </label>
  );
}
