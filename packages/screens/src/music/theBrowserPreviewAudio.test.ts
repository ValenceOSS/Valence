import { describe, expect, it } from "vitest";
import { theBrowserPreviewAudio } from "@ValenceScreens/music/theBrowserPreviewAudio";
import { theBrowserAudio } from "@ValenceScreens/music/theBrowserAudio";

describe("theBrowserPreviewAudio", () => {
  it("is one audio element of its own, apart from the music’s", () => {
    expect(theBrowserPreviewAudio()).toBe(theBrowserPreviewAudio());
    expect(theBrowserPreviewAudio()).toBeInstanceOf(HTMLAudioElement);
    expect(theBrowserPreviewAudio()).not.toBe(theBrowserAudio().audio);
  });
});
