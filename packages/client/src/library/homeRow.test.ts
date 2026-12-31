import { describe, expect, it } from "vitest";
import { aMediaSummary } from "@ValenceClient/testing/aMediaSummary";
import { homeRow } from "@ValenceClient/library/homeRow";

/**
 * A film known by a number.
 *
 * @param at - Its number.
 * @returns The film.
 */
const film = (at: number) =>
  aMediaSummary({
    id: `00000000-0000-4000-8000-${at.toString().padStart(12, "0")}`,
    title: `Film ${at.toString()}`,
  });

/**
 * An episode of one programme known by a number.
 *
 * @param at - Its number.
 * @returns The episode.
 */
const episode = (at: number) =>
  aMediaSummary({
    id: `00000000-0000-4000-9000-${at.toString().padStart(12, "0")}`,
    title: `Episode ${at.toString()}`,
    seriesId: "bluey",
    seriesTitle: "Bluey",
    seasonNumber: 1,
    episodeNumber: at,
  });

describe("homeRow", () => {
  it("draws a row of what it is given, standing a programme as one card", () => {
    const [rail] = homeRow("animation", "Animation", [
      film(1),
      episode(1),
      episode(2),
      film(2),
      film(3),
    ]);

    expect(rail?.items.map((media) => media.title)).toEqual([
      "Film 1",
      "Episode 1",
      "Film 2",
      "Film 3",
    ]);
    expect(rail?.standsForShows).toBe(true);
  });

  it("keeps every episode where the row is not collapsed", () => {
    const [rail] = homeRow(
      "show",
      "Bluey",
      [1, 2, 3, 4].map((at) => episode(at)),
      false,
    );

    expect(rail?.items).toHaveLength(4);
    expect(rail?.standsForShows).toBe(false);
  });

  it("draws nothing where there is too little for a row", () => {
    expect(homeRow("animation", "Animation", [film(1), film(2), film(3)])).toEqual([]);
  });

  it("draws a row as small as it is told it may be", () => {
    expect(homeRow("resume", "Continue watching", [film(1)], false, 1)).toHaveLength(1);
  });

  it("holds no more than a row holds, and each thing once", () => {
    const many = Array.from({ length: 30 }, (_, at) => film(at + 1));
    const [rail] = homeRow("recent", "Recently added", [...many, ...many]);

    expect(rail?.items).toHaveLength(20);
    expect(new Set(rail?.items.map((media) => media.id)).size).toBe(20);
  });
});
