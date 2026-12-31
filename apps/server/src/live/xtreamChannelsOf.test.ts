import { describe, expect, it } from "vitest";
import { xtreamChannelsOf } from "@ValenceServer/live/xtreamChannelsOf";

const LOGIN = { address: "http://line.example.com", username: "u", password: "p" };

const LINEUP = {
  categories: [
    { id: "1", name: "UK | News" },
    { id: "2", name: "UK | Sport" },
  ],
  streams: [
    {
      id: "11",
      number: "1",
      name: "News One",
      logoUrl: "http://logos/1.png",
      guideId: "news.one",
      categoryId: "1",
      isAdult: false,
      archiveDays: 3,
    },
    {
      id: "12",
      number: "2",
      name: "Sport One",
      logoUrl: null,
      guideId: null,
      categoryId: "2",
      isAdult: true,
      archiveDays: null,
    },
    {
      id: "13",
      number: "3",
      name: "Loose",
      logoUrl: null,
      guideId: null,
      categoryId: null,
      isAdult: false,
      archiveDays: null,
    },
  ],
};

describe("xtreamChannelsOf", () => {
  it("makes every channel one of Valence’s where no category was chosen", () => {
    expect(xtreamChannelsOf(LINEUP, null, LOGIN)).toStrictEqual([
      {
        number: "1",
        name: "News One",
        group: "UK | News",
        logoUrl: "http://logos/1.png",
        guideId: "news.one",
        streamUrl: "http://line.example.com/live/u/p/11.ts",
        userAgent: null,
        referrer: null,
        isAdult: false,
        archiveDays: 3,
      },
      {
        number: "2",
        name: "Sport One",
        group: "UK | Sport",
        logoUrl: null,
        guideId: null,
        streamUrl: "http://line.example.com/live/u/p/12.ts",
        userAgent: null,
        referrer: null,
        isAdult: true,
        archiveDays: null,
      },
      {
        number: "3",
        name: "Loose",
        group: null,
        logoUrl: null,
        guideId: null,
        streamUrl: "http://line.example.com/live/u/p/13.ts",
        userAgent: null,
        referrer: null,
        isAdult: false,
        archiveDays: null,
      },
    ]);
  });

  it("keeps a stream listed under two categories once, under the one that was chosen", () => {
    const twice = {
      ...LINEUP,
      streams: [
        ...LINEUP.streams,
        {
          id: "12",
          number: "2",
          name: "Sport One",
          logoUrl: null,
          guideId: null,
          categoryId: "1",
          isAdult: true,
          archiveDays: null,
        },
      ],
    };

    expect(xtreamChannelsOf(twice, null, LOGIN).map((channel) => channel.name)).toStrictEqual([
      "News One",
      "Sport One",
      "Loose",
    ]);
    expect(
      xtreamChannelsOf(twice, ["1"], LOGIN).map((channel) => [channel.name, channel.group]),
    ).toStrictEqual([
      ["News One", "UK | News"],
      ["Sport One", "UK | News"],
    ]);
  });

  it("keeps only the chosen categories, leaving out channels in none", () => {
    expect(xtreamChannelsOf(LINEUP, ["2"], LOGIN).map((channel) => channel.name)).toStrictEqual([
      "Sport One",
    ]);
    expect(xtreamChannelsOf(LINEUP, [], LOGIN)).toStrictEqual([]);
  });
});
