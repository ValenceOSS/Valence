import { describe, expect, it } from "vitest";
import { toMessage } from "@ValenceI18n/toMessage";
import { isNewlyAllHere } from "@ValenceServer/requests/arrivals/isNewlyAllHere";
import type { RequestItem } from "@ValenceContracts/schemas/MediaRequest";

/**
 * A series request whose episodes stand as given.
 *
 * @param states - Each episode's state, or `left` for one that left the library with its series.
 * @returns The request.
 */
const series = (...states: (RequestItem["state"] | "left")[]) => ({
  kind: "series" as const,
  items: states.map((state, at) => ({
    id: `00000000-0000-4000-8000-${at.toString().padStart(12, "0")}`,
    musicBrainzId: null,
    season: 1,
    episode: at + 1,
    title: "",
    airDate: null,
    state: state === "left" ? ("failed" as const) : state,
    problem: state === "left" ? toMessage("common.noLongerInTheLibrary") : null,
    problemCode: null,
    releaseTitle: null,
    downloadId: null,
    filePath: null,
    score: null,
    isFollowed: true,
    lastSearchedAt: null,
    updatedAt: "2026-10-14T00:00:00.000Z",
  })),
});

describe("isNewlyAllHere", () => {
  it("says a series is ready once, when its last episode arrives", () => {
    expect(
      isNewlyAllHere(series("available", "downloading"), series("available", "available")),
    ).toBe(true);
  });

  it("says nothing of a deleted series put back a few episodes at a time until all of it is back", () => {
    const steps = [
      series("left", "left", "left"),
      series("available", "left", "left"),
      series("available", "available", "left"),
      series("available", "available", "available"),
    ];
    const told = steps.slice(1).map((after, at) => isNewlyAllHere(steps[at] ?? null, after));

    expect(told).toEqual([false, false, true]);
  });

  it("does not say again a series already whole when an episode given up on is put there later", () => {
    expect(
      isNewlyAllHere(
        series("available", "available", "failed"),
        series("available", "available", "available"),
      ),
    ).toBe(false);
  });

  it("says a series given up on entirely is ready when it is put there by hand", () => {
    expect(isNewlyAllHere(series("failed", "failed"), series("available", "available"))).toBe(true);
  });

  it("says so where the request before could not be read, rather than saying nothing", () => {
    expect(isNewlyAllHere(null, series("available"))).toBe(true);
  });

  it("says a film, an album or a book is ready whenever it arrives", () => {
    expect(isNewlyAllHere({ kind: "film", items: [] }, { kind: "film", items: [] })).toBe(true);
  });
});
