import { describe, expect, it } from "vitest";
import { mixKindsAsked } from "@ValenceServer/music/mixes/mixKindsAsked";
import { FIRST_MIX_KINDS } from "@ValenceServer/music/mixes/FIRST_MIX_KINDS";

describe("mixKindsAsked", () => {
  it("sends an app built before it named kinds only the kinds every app reads", () => {
    expect([...mixKindsAsked(undefined)]).toEqual(FIRST_MIX_KINDS);
    expect(mixKindsAsked(undefined).has("bestOf")).toBe(false);
  });

  it("sends an app the kinds it names that Valence knows, and nothing it does not", () => {
    expect([...mixKindsAsked("bestOf,genre,somethingNew")]).toEqual(["bestOf", "genre"]);
    expect([...mixKindsAsked("")]).toEqual([]);
  });
});
