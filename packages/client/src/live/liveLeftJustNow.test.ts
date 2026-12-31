import { describe, expect, it } from "vitest";
import { liveLeftJustNow } from "@ValenceClient/live/liveLeftJustNow";
import { rememberLiveLeft } from "@ValenceClient/live/rememberLiveLeft";

const CHANNEL = { channelId: "00000000-0000-4000-8000-00000000c001" };

describe("liveLeftJustNow", () => {
  it("names what a player closed on just now, once", () => {
    rememberLiveLeft(CHANNEL, 1_000);

    expect(liveLeftJustNow(5_000)).toEqual(CHANNEL);
    expect(liveLeftJustNow(5_001)).toBeNull();
  });

  it("names nothing once the media service would have given the stream up", () => {
    rememberLiveLeft(CHANNEL, 1_000);

    expect(liveLeftJustNow(11_000)).toBeNull();
  });

  it("names nothing where no player has closed", () => {
    expect(liveLeftJustNow()).toBeNull();
  });
});
