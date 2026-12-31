import { describe, expect, it } from "vitest";
import { isKeptFromAdultChannels } from "@ValenceServer/live/isKeptFromAdultChannels";

describe("isKeptFromAdultChannels", () => {
  it("keeps anybody with an age limit below 18 anywhere from adult channels", () => {
    expect(isKeptFromAdultChannels([{ maximumAge: 18 }, { maximumAge: 12 }])).toBe(true);
    expect(isKeptFromAdultChannels([{ maximumAge: 0 }])).toBe(true);
  });

  it("keeps nobody with no limit, or a limit of 18 or more", () => {
    expect(isKeptFromAdultChannels([])).toBe(false);
    expect(isKeptFromAdultChannels([{ maximumAge: 18 }, { maximumAge: 21 }])).toBe(false);
  });
});
