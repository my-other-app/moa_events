// @vitest-environment node
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { deriveDark, sha256, splitTokens } from "../../scripts/sync-tokens.mjs";

/*
 * src/styles/tokens.css is the dashboards' generated file (@moa/dc), copied
 * by scripts/sync-tokens.mjs. Its header carries sha256(body): a hand edit
 * here fails this test. Change tokens.json in @moa/dc and re-sync instead.
 */
const here = dirname(fileURLToPath(import.meta.url));
const read = (f) => readFileSync(join(here, f), "utf8");
const tokens = read("tokens.css");

describe("shared tokens", () => {
  it("tokens.css matches its checksum header", () => {
    const { hash, body } = splitTokens(tokens);
    expect(sha256(body)).toBe(hash);
  });

  it("tokens-dark.css is what the sync script derives from tokens.css", () => {
    expect(read("tokens-dark.css")).toBe(deriveDark(tokens));
  });

  it("the site's stylesheets do not redefine a shared colour token", () => {
    const shared = new Set([...splitTokens(tokens).body.matchAll(/^\s*(--[\w-]+):/gm)].map((m) => m[1]));
    for (const f of ["discover.css", "verify.css", "event-page.css", "register.css", "site-tokens.css"]) {
      const redefined = [...read(f).matchAll(/^\s*(--[\w-]+):/gm)].map((m) => m[1]).filter((n) => shared.has(n));
      expect({ file: f, redefined }).toEqual({ file: f, redefined: [] });
    }
  });
});
