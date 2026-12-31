import { describe, expect, it } from "vitest";
import { ReleaseInSchema } from "@ValenceSDK/downloadClients/ReleaseInSchema";

describe("ReleaseInSchema", () => {
  it("refuses a magnet that is not one, and a torrent that is not base64", () => {
    expect(
      ReleaseInSchema.safeParse({
        kind: "magnet",
        title: "x",
        magnet: "https://example.com",
        infoHash: null,
      }).success,
    ).toBe(false);
    expect(
      ReleaseInSchema.safeParse({
        kind: "torrent",
        title: "x",
        torrentBase64: "not base64!",
        infoHash: null,
      }).success,
    ).toBe(false);
  });
});
