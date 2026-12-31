import { describe, expect, it, vi } from "vitest";
import { RequestItemSchema } from "@ValenceContracts/schemas/MediaRequest";
import { outlivedSeasonMatches } from "@ValenceServer/requests/seasonMatches/outlivedSeasonMatches";
import type { HeldSeasonMatch } from "@ValenceServer/requests/seasonMatches/HeldSeasonMatch";

const SET_AT = new Date("2026-12-10T00:00:00.000Z");
const BEFORE = "2026-12-09T00:00:00.000Z";
const AFTER = "2026-12-11T00:00:00.000Z";

/**
 * An episode of season two a request filed.
 *
 * @param episode - Its number.
 * @returns The item.
 */
const aFiledItem = (episode: number) =>
  RequestItemSchema.parse({
    id: `00000000-0000-4000-8000-00000000000${episode.toString()}`,
    musicBrainzId: null,
    season: 2,
    episode,
    title: "An episode",
    airDate: null,
    state: "available",
    problem: null,
    problemCode: null,
    releaseTitle: null,
    downloadId: null,
    filePath: `/library/Show/Season 02/E0${episode.toString()}.mkv`,
    score: null,
    lastSearchedAt: null,
    updatedAt: AFTER,
  });

const MATCH: HeldSeasonMatch = {
  showId: "42",
  season: 2,
  setAt: SET_AT,
  files: [1, 2].map((episode) => ({
    mediaId: `file-${episode.toString()}`,
    path: `/library/Show/Season 02/E0${episode.toString()}.mkv`,
    episode,
  })),
};

const REQUEST = { kind: "series" as const, tmdbId: 42, items: [aFiledItem(1), aFiledItem(2)] };

/**
 * Says every file was fetched by a download client, each sent when given.
 *
 * @param times - When each was sent, by its place in the season, or nothing where it is not known.
 * @returns How to ask it of some paths.
 */
const sent =
  (...times: (string | null)[]) =>
  (paths: readonly string[]) =>
    Promise.resolve(
      Object.fromEntries(
        paths.map((path, at) => [
          path,
          { source: "download" as const, via: null, release: null, sentAt: times[at] ?? null },
        ]),
      ),
    );

describe("outlivedSeasonMatches", () => {
  it("finds a season whose every file a request for the show fetched after it was matched", async () => {
    await expect(
      outlivedSeasonMatches({
        matches: [MATCH],
        requests: [REQUEST],
        originsOf: sent(AFTER, AFTER),
      }),
    ).resolves.toEqual(["file-1"]);
  });

  it("keeps a match made after the files were fetched, or where when is not known", async () => {
    for (const originsOf of [sent(BEFORE, AFTER), sent(AFTER, null), () => Promise.resolve({})]) {
      await expect(
        outlivedSeasonMatches({ matches: [MATCH], requests: [REQUEST], originsOf }),
      ).resolves.toEqual([]);
    }
  });

  it("keeps a match with a file no request for the show filed, without asking about it", async () => {
    const originsOf = vi.fn(sent(AFTER, AFTER));

    for (const request of [
      { ...REQUEST, items: [aFiledItem(1)] },
      { ...REQUEST, tmdbId: 43 },
      { ...REQUEST, items: [aFiledItem(1), { ...aFiledItem(2), filePath: "/library/other.mkv" }] },
      {
        ...REQUEST,
        items: [aFiledItem(1), { ...aFiledItem(2), filePath: "/elsewhere/Show/Season 02/E02.mkv" }],
      },
    ]) {
      await expect(
        outlivedSeasonMatches({ matches: [MATCH], requests: [request], originsOf }),
      ).resolves.toEqual([]);
    }

    expect(originsOf).not.toHaveBeenCalled();
  });
});
