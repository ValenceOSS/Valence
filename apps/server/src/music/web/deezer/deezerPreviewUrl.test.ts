import { describe, expect, it } from "vitest";
import { deezerPreviewUrl } from "@ValenceServer/music/web/deezer/deezerPreviewUrl";

describe("deezerPreviewUrl", () => {
  it("plays a track’s preview through this server by its Deezer id", () => {
    expect(deezerPreviewUrl(3128118261)).toBe("/api/music/catalogue/deezer-previews/3128118261");
  });
});
