import { describe, expect, it } from "vitest";
import { aWebThatAnswers } from "@ValenceServer/testing/aWebThatAnswers";
import { readRadioBrowser } from "@ValenceServer/radio/readRadioBrowser";

describe("readRadioBrowser", () => {
  it("reads the stations the directory finds, leaving out any that cannot be played", async () => {
    const web = aWebThatAnswers({
      "stations/search?": [
        {
          stationuuid: "u1",
          name: " Jazz FM ",
          url_resolved: "https://example.test/jazz",
          favicon: "https://example.test/logo.png",
          country: "United Kingdom",
          tags: "jazz, smooth ,,",
          codec: "MP3",
          bitrate: 128,
        },
        { stationuuid: "u2", name: "Bare", url_resolved: "https://example.test/bare" },
        { stationuuid: "u3", name: "Broken", url_resolved: "" },
        "nonsense",
      ],
    });

    await expect(readRadioBrowser(web, { order: "clickcount", limit: 10 })).resolves.toEqual([
      {
        key: "rb:u1",
        name: "Jazz FM",
        streamUrl: "https://example.test/jazz",
        logoUrl: "https://example.test/logo.png",
        defaultLogoUrl: null,
        iconScope: null,
        country: "United Kingdom",
        tags: ["jazz", "smooth"],
        codec: "MP3",
        bitrate: 128,
        isFavourite: false,
        isOwn: false,
        playedAt: null,
      },
      {
        key: "rb:u2",
        name: "Bare",
        streamUrl: "https://example.test/bare",
        logoUrl: null,
        defaultLogoUrl: null,
        iconScope: null,
        country: null,
        tags: [],
        codec: null,
        bitrate: null,
        isFavourite: false,
        isOwn: false,
        playedAt: null,
      },
    ]);
  });

  it("asks by name, country and tag, in the order wanted", async () => {
    const web = aWebThatAnswers({});

    await readRadioBrowser(web, {
      name: "jazz",
      countryCode: "GB",
      tag: "smooth",
      order: "trend",
      limit: 5,
      offset: 10,
    });

    const asked = new URL(web.json.mock.calls[0]?.[0] ?? "");

    expect(asked.searchParams.get("name")).toBe("jazz");
    expect(asked.searchParams.get("countrycode")).toBe("GB");
    expect(asked.searchParams.get("tag")).toBe("smooth");
    expect(asked.searchParams.get("order")).toBe("trend");
    expect(asked.searchParams.get("offset")).toBe("10");
  });

  it("asks without a name that is empty, and reads nothing from a strange answer", async () => {
    const web = aWebThatAnswers({ "stations/search?": { not: "a list" } });

    await expect(readRadioBrowser(web, { name: "", order: "votes", limit: 5 })).resolves.toEqual(
      [],
    );
    expect(new URL(web.json.mock.calls[0]?.[0] ?? "").searchParams.has("name")).toBe(false);
  });
});
