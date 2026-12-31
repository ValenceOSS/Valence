import { describe, expect, it } from "vitest";
import { guideOffsetKeyOf } from "@ValenceServer/live/guideOffsetKeyOf";

const CHANNEL = { id: "nick", sourceId: "iptv", guideId: "nick.us" };

describe("guideOffsetKeyOf", () => {
  it("keeps a correction under the channel, its source, or its source and guide", () => {
    expect(guideOffsetKeyOf(CHANNEL, "channel")).toBe("nick");
    expect(guideOffsetKeyOf(CHANNEL, "source")).toBe("iptv");
    expect(guideOffsetKeyOf(CHANNEL, "guide")).toBe("iptv\nnick.us");
  });

  it("has nowhere to keep a guide’s correction for a channel reading no guide", () => {
    expect(guideOffsetKeyOf({ ...CHANNEL, guideId: null }, "guide")).toBeNull();
  });
});
