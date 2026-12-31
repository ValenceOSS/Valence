import { describe, expect, it } from "vitest";
import { LIVE_LEFT } from "@ValenceClient/live/LIVE_LEFT";
import { rememberLiveLeft } from "@ValenceClient/live/rememberLiveLeft";

describe("rememberLiveLeft", () => {
  it("keeps what a player closed on, and when", () => {
    const leaving = {
      channelId: "00000000-0000-4000-8000-00000000c001",
      startsAt: "2026-12-04T09:00:00.000Z",
      endsAt: "2026-12-04T10:00:00.000Z",
    };

    rememberLiveLeft(leaving, 42);

    expect(LIVE_LEFT).toEqual({ leaving, at: 42 });
  });
});
