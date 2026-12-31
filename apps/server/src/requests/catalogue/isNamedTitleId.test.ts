import { describe, expect, it } from "vitest";
import { APPLE_ID_PREFIX } from "@ValenceServer/requests/apple/APPLE_ID_PREFIX";
import { DEEZER_ID_PREFIX } from "@ValenceServer/requests/catalogue/DEEZER_ID_PREFIX";
import { isNamedTitleId } from "@ValenceServer/requests/catalogue/isNamedTitleId";

describe("isNamedTitleId", () => {
  it("knows a title found by name on Deezer or Apple from one MusicBrainz knows", () => {
    expect(isNamedTitleId(`${DEEZER_ID_PREFIX}123`)).toBe(true);
    expect(isNamedTitleId(`${APPLE_ID_PREFIX}456`)).toBe(true);
    expect(isNamedTitleId("0b9a8a1c-1b2c-4d3e-8f4a-5b6c7d8e9f01")).toBe(false);
  });
});
