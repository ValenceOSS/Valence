import { describe, expect, it } from "vitest";
import type { RadioStation } from "@ValenceContracts/schemas/RadioStation";
import { withIcons } from "@ValenceServer/radio/withIcons";

const STATION: RadioStation = {
  key: "abc",
  name: "Jazz FM",
  streamUrl: "https://example.com/jazz",
  logoUrl: "https://example.com/favicon.ico",
  defaultLogoUrl: null,
  iconScope: null,
  country: null,
  tags: [],
  codec: null,
  bitrate: null,
  isFavourite: false,
  isOwn: false,
  playedAt: null,
};

describe("withIcons", () => {
  it("keeps the logo a station came with where no icon was chosen", () => {
    expect(withIcons([STATION], new Map())).toEqual([
      { ...STATION, defaultLogoUrl: STATION.logoUrl, iconScope: null },
    ]);
  });

  it("draws an uploaded icon from the server, and keeps the logo it came with beside it", () => {
    const [station] = withIcons(
      [STATION],
      new Map([["abc", { scope: "everyone" as const, url: null, pictureName: "abc-1.png" }]]),
    );

    expect(station).toMatchObject({
      logoUrl: "/api/radio/icons/abc-1.png",
      defaultLogoUrl: STATION.logoUrl,
      iconScope: "everyone",
    });
  });

  it("draws a pasted address as it was given", () => {
    const [station] = withIcons(
      [STATION],
      new Map([
        ["abc", { scope: "mine" as const, url: "https://example.com/big.png", pictureName: null }],
      ]),
    );

    expect(station).toMatchObject({ logoUrl: "https://example.com/big.png", iconScope: "mine" });
  });
});
