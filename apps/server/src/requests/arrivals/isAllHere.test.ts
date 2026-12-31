import { describe, expect, it } from "vitest";
import { toMessage } from "@ValenceI18n/toMessage";
import { isAllHere } from "@ValenceServer/requests/arrivals/isAllHere";
import type { RequestItem } from "@ValenceContracts/schemas/MediaRequest";

type Episode = Pick<RequestItem, "state" | "isFollowed" | "season" | "problem">;

const episode = (state: RequestItem["state"], isFollowed = true, season = 2): Episode => ({
  state,
  isFollowed,
  season,
  problem: null,
});

const left = (): Episode => ({
  ...episode("failed"),
  problem: toMessage("common.noLongerInTheLibrary"),
});

const series = (...items: Episode[]) => ({
  kind: "series" as const,
  items: items.map((item, at) => ({
    id: `00000000-0000-4000-8000-${at.toString().padStart(12, "0")}`,
    musicBrainzId: null,
    episode: at + 1,
    title: "",
    airDate: null,
    problemCode: null,
    releaseTitle: null,
    downloadId: null,
    filePath: null,
    score: null,
    lastSearchedAt: null,
    updatedAt: "2026-10-14T00:00:00.000Z",
    ...item,
  })),
});

describe("isAllHere", () => {
  it("waits for every episode asked for, not the first of them to arrive", () => {
    expect(isAllHere(series(episode("available"), episode("downloading")))).toBe(false);
    expect(isAllHere(series(episode("available"), episode("wanted")))).toBe(false);
    expect(isAllHere(series(episode("available"), episode("available")))).toBe(true);
  });

  it("waits for the rest of a season that has begun to air, not just the episodes out so far", () => {
    expect(isAllHere(series(episode("available"), episode("waiting"), episode("waiting")))).toBe(
      false,
    );
    expect(
      isAllHere(series(episode("available"), episode("available"), episode("available"))),
    ).toBe(true);
  });

  it("does not wait for a season none of which has aired yet", () => {
    expect(isAllHere(series(episode("available", true, 1), episode("waiting", true, 2)))).toBe(
      true,
    );
  });

  it("does not wait for episodes given up on or no longer followed", () => {
    expect(
      isAllHere(series(episode("available"), episode("failed"), episode("wanted", false))),
    ).toBe(true);
  });

  it("waits for episodes that left the library with their series, until they are back", () => {
    expect(isAllHere(series(episode("available"), left(), left()))).toBe(false);
    expect(isAllHere(series(episode("available"), episode("available"), left()))).toBe(false);
    expect(isAllHere(series(episode("available"), episode("available"), episode("failed")))).toBe(
      true,
    );
  });

  it("takes a series with nothing in the library as not here", () => {
    expect(isAllHere(series(episode("failed"), episode("failed")))).toBe(false);
    expect(isAllHere(series(left(), left()))).toBe(false);
  });

  it("takes a film, an album or a book as here once it arrives", () => {
    expect(isAllHere({ kind: "film", items: [] })).toBe(true);
  });
});
