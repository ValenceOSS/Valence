import { describe, expect, it } from "vitest";
import { aMediaSummary } from "@ValenceClient/testing/aMediaSummary";
import type { WatchProgress } from "@ValenceContracts/schemas/WatchProgress";
import { favouriteShowsOf } from "@ValenceClient/library/favouriteShowsOf";

const SHOWS = ["bluey", "peppa", "hey"];

/**
 * An episode of a programme.
 *
 * @param show - The programme's id.
 * @param at - Its number, which also tells it apart.
 * @returns The episode.
 */
const episode = (show: string, at: number) =>
  aMediaSummary({
    id: `00000000-0000-4000-8000-${(SHOWS.indexOf(show) + 1).toString()}${at.toString().padStart(11, "0")}`,
    title: `${show} ${at.toString()}`,
    seriesId: show,
    seriesTitle: show,
    seasonNumber: 1,
    episodeNumber: at,
  });

/**
 * How far somebody got through something, and when.
 *
 * @param mediaId - What they watched.
 * @param updatedAt - When they last did.
 * @param change - Whatever else differs.
 * @returns The progress.
 */
const seen = (
  mediaId: string,
  updatedAt: string,
  change: Partial<WatchProgress> = {},
): WatchProgress => ({
  mediaId,
  positionSeconds: 600,
  durationSeconds: 1200,
  isFinished: false,
  updatedAt,
  ...change,
});

describe("favouriteShowsOf", () => {
  it("puts the programme with the most episodes watched first", () => {
    const watched = [episode("bluey", 1), episode("bluey", 2), episode("peppa", 1)];
    const progress = new Map([
      [watched[0]?.id ?? "", seen(watched[0]?.id ?? "", "2026-01-01T00:00:00.000Z")],
      [watched[1]?.id ?? "", seen(watched[1]?.id ?? "", "2026-01-02T00:00:00.000Z")],
      [watched[2]?.id ?? "", seen(watched[2]?.id ?? "", "2026-02-01T00:00:00.000Z")],
    ]);

    expect(favouriteShowsOf(watched, progress, 5).map((show) => show.showId)).toEqual([
      "bluey",
      "peppa",
    ]);
  });

  it("puts the one watched last first between two watched as much", () => {
    const watched = [episode("bluey", 1), episode("peppa", 1)];
    const progress = new Map([
      [watched[0]?.id ?? "", seen(watched[0]?.id ?? "", "2026-01-01T00:00:00.000Z")],
      [watched[1]?.id ?? "", seen(watched[1]?.id ?? "", "2026-02-01T00:00:00.000Z")],
    ]);

    expect(favouriteShowsOf(watched, progress, 5).map((show) => show.showId)).toEqual([
      "peppa",
      "bluey",
    ]);
  });

  it("remembers the episode watched last, and the library it is in", () => {
    const watched = [episode("bluey", 1), episode("bluey", 2)];
    const progress = new Map([
      [watched[0]?.id ?? "", seen(watched[0]?.id ?? "", "2026-03-01T00:00:00.000Z")],
      [watched[1]?.id ?? "", seen(watched[1]?.id ?? "", "2026-01-01T00:00:00.000Z")],
    ]);

    expect(favouriteShowsOf(watched, progress, 5)).toEqual([
      { libraryId: watched[0]?.libraryId, showId: "bluey", lastWatched: watched[0] },
    ]);
  });

  it("leaves out films, and what was only started for a moment", () => {
    const film = aMediaSummary();
    const glanced = episode("bluey", 1);
    const progress = new Map([
      [film.id, seen(film.id, "2026-01-01T00:00:00.000Z")],
      [glanced.id, seen(glanced.id, "2026-01-01T00:00:00.000Z", { positionSeconds: 5 })],
    ]);

    expect(favouriteShowsOf([film, glanced], progress, 5)).toEqual([]);
  });

  it("counts an episode watched to the end", () => {
    const finished = episode("bluey", 1);
    const progress = new Map([
      [
        finished.id,
        seen(finished.id, "2026-01-01T00:00:00.000Z", { positionSeconds: 0, isFinished: true }),
      ],
    ]);

    expect(favouriteShowsOf([finished], progress, 5).map((show) => show.showId)).toEqual(["bluey"]);
  });

  it("gives back no more programmes than asked for", () => {
    const watched = [episode("bluey", 1), episode("peppa", 1), episode("hey", 1)];
    const progress = new Map(
      watched.map((media) => [media.id, seen(media.id, "2026-01-01T00:00:00.000Z")]),
    );

    expect(favouriteShowsOf(watched, progress, 2)).toHaveLength(2);
  });
});
