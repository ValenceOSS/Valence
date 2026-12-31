import { describe, expect, it } from "vitest";
import type { VideoChapter } from "@ValenceContracts/schemas/VideoChapter";
import { chooseBookChapters } from "@ValenceServer/chapters/chooseBookChapters";
import type { HeardFile } from "@ValenceServer/chapters/chaptersAcross";
import type { BookChapterSources } from "@ValenceServer/chapters/chooseBookChapters";

const files = (...titles: string[]) =>
  titles.map((title) => ({ title, durationSeconds: 100, marks: [] }));

const called = (...titles: string[]) =>
  titles.map((title, at) => ({ title, startSeconds: at * 100, endSeconds: (at + 1) * 100 }));

const found = (chapters: VideoChapter[]) => ({
  foundBy: "catalogue" as const,
  tried: [],
  lookedAt: "2026-12-22T00:00:00.000Z",
  lastsSeconds: 200,
  chapters,
});

const NOTHING: BookChapterSources = {
  edits: { use: "automatic", edited: null },
  matched: [],
  found: null,
  bookNames: [],
  prefersFound: false,
};

const titlesOf = (own: readonly HeardFile[], sources: Partial<BookChapterSources>) =>
  chooseBookChapters(own, { ...NOTHING, ...sources }).map((file) => file.title);

describe("chooseBookChapters", () => {
  const unnamed = files("Track 1", "Track 2");
  const named = files("Dawn", "Dusk");
  const other = found(called("Found one", "Found two"));

  it("uses found titles only where the files name nothing, unless found ones are preferred", () => {
    expect(titlesOf(unnamed, { found: other })).toEqual(["Found one", "Found two"]);
    expect(titlesOf(named, { found: other })).toEqual(["Dawn", "Dusk"]);
    expect(titlesOf(named, { found: other, prefersFound: true })).toEqual([
      "Found one",
      "Found two",
    ]);
  });

  it("follows what was chosen for the book", () => {
    const matched = called("Matched one", "Matched two");

    expect(
      titlesOf(unnamed, { found: other, matched, edits: { use: "files", edited: null } }),
    ).toEqual(["Track 1", "Track 2"]);
    expect(titlesOf(named, { found: other, edits: { use: "found", edited: null } })).toEqual([
      "Found one",
      "Found two",
    ]);
    expect(titlesOf(named, { found: other, matched })).toEqual(["Matched one", "Matched two"]);
  });

  it("takes found names over a match that only numbers its chapters", () => {
    const matched = called("Chapter 1", "Chapter 2");
    const numbered = found(called("Part 1", "Part 2"));

    expect(titlesOf(unnamed, { found: other, matched })).toEqual(["Found one", "Found two"]);
    expect(titlesOf(named, { found: other, matched })).toEqual(["Chapter 1", "Chapter 2"]);
    expect(titlesOf(unnamed, { found: numbered, matched })).toEqual(["Chapter 1", "Chapter 2"]);
    expect(titlesOf(unnamed, { matched })).toEqual(["Chapter 1", "Chapter 2"]);
    expect(
      titlesOf(named, { found: other, matched, edits: { use: "found", edited: null } }),
    ).toEqual(["Found one", "Found two"]);
  });

  it("puts titles typed by hand over everything", () => {
    expect(
      titlesOf(named, {
        matched: called("Matched one", "Matched two"),
        edits: { use: "files", edited: { lastsSeconds: 200, chapters: called("One", "Two") } },
      }),
    ).toEqual(["One", "Two"]);
  });

  it("keeps typed titles where the files’ last mark stops short of the end", () => {
    const file = {
      title: "Harbour Lights",
      durationSeconds: 200,
      marks: [{ title: "Dawn", startSeconds: 0, endSeconds: 150 }],
    };
    const chapters = [{ title: "Daybreak", startSeconds: 0, endSeconds: 150 }];
    const edits = { use: "automatic" as const, edited: { lastsSeconds: 200, chapters } };

    expect(titlesOf([file], { edits })).toEqual(["Daybreak"]);
  });

  it("passes over chapters that no longer last as long as the files", () => {
    const edited = { lastsSeconds: 300, chapters: called("One", "Two", "Three") };

    expect(titlesOf(unnamed, { found: other, edits: { use: "automatic", edited } })).toEqual([
      "Found one",
      "Found two",
    ]);
  });
});
