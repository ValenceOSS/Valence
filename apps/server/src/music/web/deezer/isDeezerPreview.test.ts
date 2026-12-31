import { describe, expect, it } from "vitest";
import { isDeezerPreview } from "@ValenceServer/music/web/deezer/isDeezerPreview";

describe("isDeezerPreview", () => {
  it("takes one of Deezer’s previews", () => {
    expect(
      isDeezerPreview("https://cdnt-preview.dzcdn.net/api/1/1/c/9/a.mp3?hdnea=exp=1~hmac=x"),
    ).toBe(true);
  });

  it("refuses anything else", () => {
    expect(isDeezerPreview("http://cdnt-preview.dzcdn.net/a.mp3")).toBe(false);
    expect(isDeezerPreview("https://dzcdn.net.example.com/a.mp3")).toBe(false);
    expect(isDeezerPreview("https://cdnt-preview.dzcdn.net:8443/a.mp3")).toBe(false);
    expect(isDeezerPreview("https://user:pass@cdnt-preview.dzcdn.net/a.mp3")).toBe(false);
    expect(isDeezerPreview("https://example.com/a.mp3")).toBe(false);
    expect(isDeezerPreview("not an address")).toBe(false);
  });
});
