import { describe, expect, it } from "vitest";
import { syntheticJellyfinId } from "@ValenceServer/jellyfin/syntheticJellyfinId";

describe("syntheticJellyfinId", () => {
  it("tells different things and different kinds apart", () => {
    expect(syntheticJellyfinId("show", "a")).not.toBe(syntheticJellyfinId("show", "b"));
    expect(syntheticJellyfinId("show", "a")).not.toBe(syntheticJellyfinId("season", "a"));
  });
});
