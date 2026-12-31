import { describe, expect, it } from "vitest";
import { CHANNELS } from "@ValenceLabsSite/pages/media/CHANNELS";
import { scheduleOf } from "@ValenceLabsSite/pages/media/scheduleOf";

const HOUR_MS = 60 * 60 * 1000;

describe("scheduleOf", () => {
  it("fills every channel with shows from before the start until past the end, end to end", () => {
    const from = 10 * HOUR_MS;
    const until = from + 4 * HOUR_MS;
    const programmes = scheduleOf(from, until);

    for (const channel of CHANNELS.filter((each) => each.shows.length > 0)) {
      const own = programmes.filter((programme) => programme.channelId === channel.id);

      expect(own[0]?.startsAt).toBeLessThanOrEqual(from);
      expect(own.at(-1)?.endsAt).toBeGreaterThanOrEqual(until);
      own.slice(1).forEach((programme, index) => {
        expect(programme.startsAt).toBe(own[index]?.endsAt);
      });
    }
  });

  it("leaves a channel with no shows with no guide", () => {
    expect(scheduleOf(0, HOUR_MS).some((programme) => programme.channelId === "parliament")).toBe(
      false,
    );
  });
});
