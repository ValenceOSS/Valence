import { describe, expect, it } from "vitest";
import { isSoundtrackOf } from "@ValenceServer/onScreen/isSoundtrackOf";

describe("isSoundtrackOf", () => {
  it.each([
    ["The Diver's Moon - Music From the Motion Picture", "The Diver’s Moon"],
    ["Harbour: Season 4 (Original Series Soundtrack)", "Harbour"],
    ["Songs from Harbour", "Harbour"],
  ])("takes %s for %s", (album, title) => {
    expect(isSoundtrackOf(album, title)).toBe(true);
  });

  it.each([
    ["Harbour", "Harbour"],
    ["Harbourside (Original Soundtrack)", "Harbour"],
    ["Karaoke: Songs from Harbour", "Harbour"],
    ["A Soundtrack", "???"],
  ])("leaves %s out for %s", (album, title) => {
    expect(isSoundtrackOf(album, title)).toBe(false);
  });
});
