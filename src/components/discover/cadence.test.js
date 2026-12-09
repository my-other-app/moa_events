import { describe, expect, it } from "vitest";
import { cadencePhrase } from "./eventparts";

describe("cadencePhrase (Figma W10.05's 'runs about one event a month'; batch 5 events_per_month)", () => {
  it("says how often the club runs events, and nothing when it is rare or unknown", () => {
    expect(cadencePhrase(1)).toBe("about one event a month");
    expect(cadencePhrase(0.8)).toBe("about one event a month");
    expect(cadencePhrase(2.6)).toBe("about 3 events a month");
    expect(cadencePhrase(0.5)).toBe("about one event every two months");
    expect(cadencePhrase(0.2)).toBeNull();
    expect(cadencePhrase(null)).toBeNull();
  });
});
