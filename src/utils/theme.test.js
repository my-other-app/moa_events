import { afterEach, describe, expect, it } from "vitest";
import { THEME_KEY, THEME_SCRIPT, applyTheme, currentTheme, storedTheme } from "./theme";

afterEach(() => {
  localStorage.clear();
  delete document.documentElement.dataset.theme;
  document.documentElement.style.colorScheme = "";
});

describe("themes", () => {
  it("is light until the person picks dark, and keeps the pick", () => {
    expect(storedTheme()).toBe("light");
    expect(currentTheme()).toBe("light");
    expect(applyTheme("dark")).toBe("dark");
    expect(document.documentElement.dataset.theme).toBe("dark");
    expect(localStorage.getItem(THEME_KEY)).toBe("dark");
    expect(storedTheme()).toBe("dark");
    expect(currentTheme()).toBe("dark");
  });

  it("treats anything else as light", () => {
    localStorage.setItem(THEME_KEY, "sepia");
    expect(storedTheme()).toBe("light");
    expect(applyTheme("neon")).toBe("light");
  });

  it("the head script puts a kept dark theme on the page before it is drawn", () => {
    localStorage.setItem(THEME_KEY, "dark");
    new Function(THEME_SCRIPT)();
    expect(document.documentElement.dataset.theme).toBe("dark");
    localStorage.setItem(THEME_KEY, "light");
    delete document.documentElement.dataset.theme;
    new Function(THEME_SCRIPT)();
    expect(document.documentElement.dataset.theme).toBeUndefined();
  });
});
