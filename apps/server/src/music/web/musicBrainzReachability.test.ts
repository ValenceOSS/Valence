import { describe, expect, it } from "vitest";
import { musicBrainzReachability } from "@ValenceServer/music/web/musicBrainzReachability";

describe("musicBrainzReachability", () => {
  it("knows nothing of a server until it is asked, then whether it answered, and when that changes", () => {
    expect(musicBrainzReachability.of("http://mb:5000")).toBeNull();
    expect(musicBrainzReachability.heard("http://mb:5000", false)).toBe(true);
    expect(musicBrainzReachability.of("http://mb:5000")).toBe(false);
    expect(musicBrainzReachability.heard("http://mb:5000", false)).toBe(false);
    expect(musicBrainzReachability.heard("http://mb:5000", true)).toBe(true);
    expect(musicBrainzReachability.of("http://mb:5000")).toBe(true);
    expect(musicBrainzReachability.of("http://other:5000")).toBeNull();
  });
});
