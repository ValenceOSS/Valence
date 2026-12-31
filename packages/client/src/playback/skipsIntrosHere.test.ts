import { describe, expect, it } from "vitest";
import { skipsIntrosHere } from "@ValenceClient/playback/skipsIntrosHere";

describe("skipsIntrosHere", () => {
  it("skips where the profile chose to, watching alone", () => {
    expect(skipsIntrosHere({ isOn: true, party: undefined })).toBe(true);
    expect(skipsIntrosHere({ isOn: true, party: null })).toBe(true);
  });

  it("never skips where the profile did not choose to", () => {
    expect(skipsIntrosHere({ isOn: false, party: undefined })).toBe(false);
    expect(skipsIntrosHere({ isOn: false, party: { isHost: true } })).toBe(false);
  });

  it("skips in a watch party only for its host, whose skip moves the room", () => {
    expect(skipsIntrosHere({ isOn: true, party: { isHost: true } })).toBe(true);
    expect(skipsIntrosHere({ isOn: true, party: { isHost: false } })).toBe(false);
  });
});
