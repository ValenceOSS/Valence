import { describe, expect, it } from "vitest";
import { channelsWithin } from "@ValenceCore/functions/channelsWithin";

describe("channelsWithin", () => {
  it("keeps every channel where there is no limit, or room for each", () => {
    expect(channelsWithin(8, null)).toBe(8);
    expect(channelsWithin(6, 640)).toBe(6);
  });

  it("folds surround into stereo where the limit starves it", () => {
    expect(channelsWithin(8, 128)).toBe(2);
    expect(channelsWithin(6, 192)).toBe(2);
  });

  it("never adds a channel", () => {
    expect(channelsWithin(1, 32)).toBe(1);
    expect(channelsWithin(2, 96)).toBe(2);
  });
});
