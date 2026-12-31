import { describe, expect, it } from "vitest";
import { mixAsShown } from "@ValenceServer/music/mixes/mixAsShown";
import { FIRST_MIX_KINDS } from "@ValenceServer/music/mixes/FIRST_MIX_KINDS";
import type { MixKind } from "@ValenceContracts/schemas/MusicMix";

const FIRST = new Set(FIRST_MIX_KINDS);

describe("mixAsShown", () => {
  it("sends a mix as it is to an app that knows its kind", () => {
    expect(mixAsShown({ id: "best-of-a", kind: "bestOf" }, new Set(["bestOf"]))).toEqual({
      id: "best-of-a",
      kind: "bestOf",
    });
    expect(mixAsShown({ id: "decade-1990", kind: "decade" }, FIRST)).toEqual({
      id: "decade-1990",
      kind: "decade",
    });
  });

  it("sends a plain library mix to an older app as a genre mix, which it shelves and plays alike", () => {
    expect(mixAsShown({ id: "best-of-a", kind: "bestOf" }, FIRST)).toEqual({
      id: "best-of-a",
      kind: "genre",
    });
    expect(mixAsShown({ id: "unplayed", kind: "unplayed" }, FIRST)).toEqual({
      id: "unplayed",
      kind: "genre",
    });
  });

  it("leaves out a mix the app has no way to show", () => {
    expect(mixAsShown({ id: "best-of-a", kind: "bestOf" }, new Set<MixKind>(["daily"]))).toBe(null);
  });
});
