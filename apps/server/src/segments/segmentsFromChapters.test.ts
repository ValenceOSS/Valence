import { describe, expect, it } from "vitest";
import { z } from "zod";
import { segmentsFromChapters } from "@ValenceServer/segments/segmentsFromChapters";

const FfprobeChaptersSchema = z.object({
  chapters: z.array(
    z.object({
      start_time: z.string(),
      end_time: z.string(),
      tags: z.record(z.string(), z.string()).default({}),
    }),
  ),
});

/**
 * Reads the chapters of `ffprobe -show_chapters -of json` as the media service hands them on: each
 * one's start and end in seconds, and its title tag in whatever case the container wrote it.
 *
 * @param printed - What ffprobe printed.
 * @returns The chapters.
 */
const chaptersOf = (printed: string) =>
  FfprobeChaptersSchema.parse(JSON.parse(printed)).chapters.map((chapter) => ({
    title: Object.entries(chapter.tags).find(([key]) => key.toLowerCase() === "title")?.[1] ?? null,
    startSeconds: Number(chapter.start_time),
    endSeconds: Number(chapter.end_time),
  }));

const ANIME_EPISODE = `{
  "chapters": [
    { "id": 1, "time_base": "1/1000000000", "start": 0, "start_time": "0.000000", "end": 95011000000, "end_time": "95.011000", "tags": { "title": "Prologue" } },
    { "id": 2, "time_base": "1/1000000000", "start": 95011000000, "start_time": "95.011000", "end": 185018000000, "end_time": "185.018000", "tags": { "title": "Opening" } },
    { "id": 3, "time_base": "1/1000000000", "start": 185018000000, "start_time": "185.018000", "end": 1328994000000, "end_time": "1328.994000", "tags": { "title": "Part A" } },
    { "id": 4, "time_base": "1/1000000000", "start": 1328994000000, "start_time": "1328.994000", "end": 1418999000000, "end_time": "1418.999000", "tags": { "title": "ED" } },
    { "id": 5, "time_base": "1/1000000000", "start": 1418999000000, "start_time": "1418.999000", "end": 1440021000000, "end_time": "1440.021000", "tags": { "title": "Preview" } }
  ]
}`;

const BLU_RAY_FILM = `{
  "chapters": [
    { "id": 0, "time_base": "1/1000000000", "start": 0, "start_time": "0.000000", "end": 41000000000, "end_time": "41.000000", "tags": { "title": "Chapter 01" } },
    { "id": 1, "time_base": "1/1000000000", "start": 41000000000, "start_time": "41.000000", "end": 203500000000, "end_time": "203.500000", "tags": { "title": "Chapter 02 - Opening Credits" } },
    { "id": 2, "time_base": "1/1000000000", "start": 203500000000, "start_time": "203.500000", "end": 7010000000000, "end_time": "7010.000000", "tags": { "title": "Chapter 03" } },
    { "id": 3, "time_base": "1/1000000000", "start": 7010000000000, "start_time": "7010.000000", "end": 7480000000000, "end_time": "7480.000000", "tags": { "title": "Chapter 04 - End Credits" } },
    { "id": 4, "time_base": "1/1000000000", "start": 7480000000000, "start_time": "7480.000000", "end": 7560000000000, "end_time": "7560.000000", "tags": { "title": "Chapter 05" } }
  ]
}`;

const MP4_EPISODE = `{
  "chapters": [
    { "id": 0, "time_base": "1/1000", "start": 0, "start_time": "0.000000", "end": 0, "end_time": "0.000000", "tags": { "TITLE": "RECAP" } },
    { "id": 1, "time_base": "1/1000", "start": 52000, "start_time": "52.000000", "end": 52000, "end_time": "52.000000", "tags": { "TITLE": "INTRO" } },
    { "id": 2, "time_base": "1/1000", "start": 104500, "start_time": "104.500000", "end": 104500, "end_time": "104.500000", "tags": { "TITLE": "Episode" } },
    { "id": 3, "time_base": "1/1000", "start": 2550000, "start_time": "2550.000000", "end": 2550000, "end_time": "2550.000000", "tags": { "TITLE": "CREDITS" } }
  ]
}`;

describe("segmentsFromChapters", () => {
  it("reads an anime episode’s opening, ending and preview", () => {
    expect(segmentsFromChapters(chaptersOf(ANIME_EPISODE), 1440.021)).toEqual([
      { kind: "intro", startSeconds: 95.011, endSeconds: 185.018, source: "chapter" },
      { kind: "credits", startSeconds: 1328.994, endSeconds: 1418.999, source: "chapter" },
      { kind: "preview", startSeconds: 1418.999, endSeconds: 1440.021, source: "chapter" },
    ]);
  });

  it("reads a numbered film’s opening and end credits, leaving the scene after them to play", () => {
    expect(segmentsFromChapters(chaptersOf(BLU_RAY_FILM), 7560)).toEqual([
      { kind: "intro", startSeconds: 41, endSeconds: 203.5, source: "chapter" },
      { kind: "credits", startSeconds: 7010, endSeconds: 7480, source: "chapter" },
    ]);
  });

  it("runs a chapter with no end of its own to the next one, or to the end of the file", () => {
    expect(segmentsFromChapters(chaptersOf(MP4_EPISODE), 2640)).toEqual([
      { kind: "recap", startSeconds: 0, endSeconds: 52, source: "chapter" },
      { kind: "intro", startSeconds: 52, endSeconds: 104.5, source: "chapter" },
      { kind: "credits", startSeconds: 2550, endSeconds: 2640, source: "chapter" },
    ]);
  });

  it("takes chapters of the same kind side by side as one", () => {
    expect(
      segmentsFromChapters(
        [
          { title: "Story", startSeconds: 0, endSeconds: 2400 },
          { title: "Ending", startSeconds: 2400, endSeconds: 2460 },
          { title: "End Credits", startSeconds: 2460, endSeconds: 2580 },
        ],
        2580,
      ),
    ).toEqual([{ kind: "credits", startSeconds: 2400, endSeconds: 2580, source: "chapter" }]);
  });

  it("leaves out a chapter too long or too far in to be what it is called", () => {
    expect(
      segmentsFromChapters(
        [
          { title: "Intro", startSeconds: 0, endSeconds: 900 },
          { title: "Credits", startSeconds: 900, endSeconds: 905 },
          { title: "Story", startSeconds: 905, endSeconds: 2640 },
        ],
        2640,
      ),
    ).toEqual([]);
  });

  it("finds nothing in a file without named chapters", () => {
    expect(segmentsFromChapters([], 2640)).toEqual([]);
    expect(
      segmentsFromChapters([{ title: null, startSeconds: 0, endSeconds: 2640 }], 2640),
    ).toEqual([]);
  });
});
