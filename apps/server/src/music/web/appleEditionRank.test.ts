import { describe, expect, it } from "vitest";
import { appleEditionRank } from "@ValenceServer/music/web/appleEditionRank";

describe("appleEditionRank", () => {
  it("fits an edition marked like the release first", () => {
    expect(appleEditionRank("Helicopter - Single", "single")).toBe(0);
    expect(appleEditionRank("Helicopter", "album")).toBe(0);
    expect(appleEditionRank("Helicopter - EP", "ep")).toBe(0);
  });

  it("takes an EP for a single, or a single for an EP, ahead of an album", () => {
    expect(appleEditionRank("Helicopter - EP", "single")).toBe(1);
    expect(appleEditionRank("Helicopter - Single", "ep")).toBe(1);
    expect(appleEditionRank("Helicopter", "single")).toBe(2);
    expect(appleEditionRank("Helicopter - Single", "album")).toBe(2);
  });

  it("counts a live record or a compilation as an album", () => {
    expect(appleEditionRank("Live at Home", "live")).toBe(0);
    expect(appleEditionRank("The Best Of", "compilation")).toBe(0);
  });

  it("fits every edition equally where the type is not known", () => {
    expect(appleEditionRank("Helicopter - Single", null)).toBe(0);
    expect(appleEditionRank("Helicopter", undefined)).toBe(0);
  });
});
