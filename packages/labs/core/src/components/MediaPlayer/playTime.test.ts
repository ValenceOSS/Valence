import { describe, expect, it } from "vitest";
import { playTime } from "@ValenceLabs/core/components/MediaPlayer/playTime";

describe("playTime", () => {
  it("writes minutes and seconds, and hours past the hour", () => {
    expect(playTime(245)).toBe("4:05");
    expect(playTime(3723)).toBe("1:02:03");
  });

  it("writes nothing it cannot know as the start", () => {
    expect(playTime(Number.NaN)).toBe("0:00");
    expect(playTime(-4)).toBe("0:00");
  });
});
