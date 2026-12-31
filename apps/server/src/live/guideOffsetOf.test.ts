import { describe, expect, it } from "vitest";
import { guideOffsetOf } from "@ValenceServer/live/guideOffsetOf";

const CHANNEL = { id: "nick", sourceId: "iptv", guideId: "nick.us" };

describe("guideOffsetOf", () => {
  it("moves a channel by nothing where nothing was corrected", () => {
    expect(guideOffsetOf(CHANNEL, [])).toBe(0);
  });

  it("takes the channel’s own correction over its guide’s and its source’s", () => {
    expect(
      guideOffsetOf(CHANNEL, [
        { scope: "source", key: "iptv", minutes: 60 },
        { scope: "guide", key: "iptv\nnick.us", minutes: -30 },
        { scope: "channel", key: "nick", minutes: -120 },
      ]),
    ).toBe(-120);
  });

  it("takes its guide’s correction over its source’s", () => {
    expect(
      guideOffsetOf(CHANNEL, [
        { scope: "source", key: "iptv", minutes: 60 },
        { scope: "guide", key: "iptv\nnick.us", minutes: -30 },
      ]),
    ).toBe(-30);
  });

  it("takes its source’s correction where nothing nearer was made", () => {
    expect(
      guideOffsetOf({ ...CHANNEL, guideId: null }, [{ scope: "source", key: "iptv", minutes: 60 }]),
    ).toBe(60);
  });
});
