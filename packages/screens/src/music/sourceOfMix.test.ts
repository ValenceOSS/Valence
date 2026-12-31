import { describe, expect, it } from "vitest";
import { sourceOfMix } from "@ValenceScreens/music/sourceOfMix";

describe("sourceOfMix", () => {
  it("plays a station or a radio mix as radio, and any other mix as its songs, each marked as a mix", () => {
    expect(sourceOfMix({ id: "r", kind: "radio", title: "Muse Radio" })).toEqual({
      kind: "radio",
      id: "r",
      name: "Muse Radio",
      isMix: true,
    });
    expect(sourceOfMix({ id: "s", kind: "station", title: "Rock" }).kind).toBe("radio");
    expect(sourceOfMix({ id: "d", kind: "daily", title: "Daily Mix 1" })).toEqual({
      kind: "tracks",
      id: "d",
      name: "Daily Mix 1",
      isMix: true,
    });
  });
});
