import { describe, expect, it } from "vitest";
import { webAlbumTitleKey } from "@ValenceServer/music/web/webAlbumTitleKey";

describe("webAlbumTitleKey", () => {
  it("sets aside how Apple marks a single or an EP", () => {
    expect(webAlbumTitleKey("Relaxed - Single")).toBe(webAlbumTitleKey("Relaxed"));
    expect(webAlbumTitleKey("Relaxed - EP")).toBe(webAlbumTitleKey("Relaxed"));
  });

  it("sets aside case and an edition after the title", () => {
    expect(webAlbumTitleKey("RELAXED (Deluxe Edition)")).toBe(webAlbumTitleKey("Relaxed"));
  });

  it("keeps two different titles apart", () => {
    expect(webAlbumTitleKey("Relaxed")).not.toBe(webAlbumTitleKey("Unwound"));
  });
});
