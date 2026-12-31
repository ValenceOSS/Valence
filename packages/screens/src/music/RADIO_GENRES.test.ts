import { describe, expect, it } from "vitest";
import { RADIO_GENRES } from "@ValenceScreens/music/RADIO_GENRES";

describe("RADIO_GENRES", () => {
  it("names each genre once, by a tag the directory uses in lower case", () => {
    expect(new Set(RADIO_GENRES.map((one) => one.tag)).size).toBe(RADIO_GENRES.length);
    expect(new Set(RADIO_GENRES.map((one) => one.label)).size).toBe(RADIO_GENRES.length);
    expect(RADIO_GENRES.every((one) => one.tag === one.tag.toLowerCase())).toBe(true);
  });
});
