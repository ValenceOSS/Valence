import { describe, expect, it } from "vitest";
import { isAudiobookInFront } from "@ValenceScreens/listening/isAudiobookInFront";

describe("isAudiobookInFront", () => {
  it("puts the audiobook in front where there is one, unless music came to the front after it", () => {
    expect(isAudiobookInFront(true, true, null)).toBe(true);
    expect(isAudiobookInFront(true, false, "audiobook")).toBe(true);
    expect(isAudiobookInFront(true, false, null)).toBe(true);
    expect(isAudiobookInFront(true, false, "music")).toBe(false);
    expect(isAudiobookInFront(true, true, "music")).toBe(true);
  });

  it("never puts it in front with no book", () => {
    expect(isAudiobookInFront(false, true, "audiobook")).toBe(false);
  });
});
