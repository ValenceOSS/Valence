import { describe, expect, it } from "vitest";
import { chartOf } from "@ValenceServer/music/editors/chartOf";

describe("chartOf", () => {
  it("reads a country’s chart into its size, place and country", () => {
    expect(chartOf("Top 100: Nigeria")).toEqual({
      size: 100,
      place: "Nigeria",
      country: "NG",
      isCity: false,
    });
    expect(chartOf("Top 25: Spain")?.country).toBe("ES");
  });

  it("knows a country by the short name a chart gives it", () => {
    expect(chartOf("Top 100: USA")?.country).toBe("US");
    expect(chartOf("Top 100: UK")?.country).toBe("GB");
    expect(chartOf("Top 100: Antigua and Barbuda")?.country).toBe("AG");
  });

  it("gives the world’s chart no country", () => {
    expect(chartOf("Top 100: Global")).toEqual({
      size: 100,
      place: "Global",
      country: null,
      isCity: false,
    });
  });

  it("reads nothing from a name that is not a chart’s", () => {
    expect(chartOf("Christmas Hits")).toBeNull();
    expect(chartOf("Top Songs of 2026: Global")).toBeNull();
  });

  it("takes any other place to be a city, of no country", () => {
    expect(chartOf("Top 25: New York City")).toEqual({
      size: 25,
      place: "New York City",
      country: null,
      isCity: true,
    });
  });
});
