import { describe, expect, it } from "vitest";
import { chooseVideoChapters } from "@ValenceServer/chapters/chooseVideoChapters";

const own = [{ title: "Opening", startSeconds: 0, endSeconds: 1000 }];
const split = [
  { title: null, startSeconds: 0, endSeconds: 500 },
  { title: null, startSeconds: 500, endSeconds: 1000 },
];
const typed = [{ title: "Typed", startSeconds: 0, endSeconds: 1000 }];
const found = {
  foundBy: "scenes" as const,
  tried: [],
  lookedAt: "2026-12-22T00:00:00.000Z",
  lastsSeconds: 1000,
  chapters: split,
};
const automatic = { use: "automatic" as const, edited: null };

describe("chooseVideoChapters", () => {
  it("splits only a file with no chapters, while the server splits films", () => {
    const sources = { lastsSeconds: 1000, edits: automatic, found, splitsAtScenes: true };

    expect(chooseVideoChapters([], sources)).toEqual(split);
    expect(chooseVideoChapters(own, sources)).toEqual(own);
    expect(chooseVideoChapters([], { ...sources, splitsAtScenes: false })).toEqual([]);
    expect(chooseVideoChapters([], { ...sources, lastsSeconds: 2000 })).toEqual([]);
  });

  it("follows what was chosen, and titles typed by hand first", () => {
    const sources = { lastsSeconds: 1000, found, splitsAtScenes: true };

    expect(chooseVideoChapters([], { ...sources, edits: { use: "files", edited: null } })).toEqual(
      [],
    );
    expect(chooseVideoChapters(own, { ...sources, edits: { use: "found", edited: null } })).toEqual(
      split,
    );
    expect(
      chooseVideoChapters(own, {
        ...sources,
        edits: { use: "files", edited: { lastsSeconds: 1000, chapters: typed } },
      }),
    ).toEqual(typed);
  });

  it("keeps typed titles for a film whose length is not known", () => {
    expect(
      chooseVideoChapters(own, {
        lastsSeconds: 0,
        found: null,
        splitsAtScenes: false,
        edits: { use: "automatic", edited: { lastsSeconds: 0, chapters: typed } },
      }),
    ).toEqual(typed);
  });
});
