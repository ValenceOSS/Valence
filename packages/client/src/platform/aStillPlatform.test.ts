import { describe, expect, it } from "vitest";
import { aStillPlatform } from "@ValenceClient/platform/aStillPlatform";

describe("aStillPlatform", () => {
  it("keeps a preference in memory until it is forgotten", () => {
    const { store } = aStillPlatform();

    store.write("valence.theme", "dark");

    expect(store.read("valence.theme")).toBe("dark");

    store.forget("valence.theme");

    expect(store.read("valence.theme")).toBeNull();
  });

  it("keeps nothing between two platforms", () => {
    aStillPlatform().store.write("valence.theme", "dark");

    expect(aStillPlatform().store.read("valence.theme")).toBeNull();
  });
});
