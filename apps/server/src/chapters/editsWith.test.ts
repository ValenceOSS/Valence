import { describe, expect, it } from "vitest";
import { editsWith } from "@ValenceServer/chapters/editsWith";

const beneath = [
  { title: "Chapter 1", startSeconds: 0, endSeconds: 10 },
  { title: null, startSeconds: 10, endSeconds: 25 },
];

const untouched = { beneath, lastsSeconds: 25 };

const sent = (...chapters: [title: string, startSeconds: number][]) => ({
  use: "automatic" as const,
  chapters: chapters.map(([title, startSeconds]) => ({ title, startSeconds })),
});

describe("editsWith", () => {
  it("keeps titles and times, each chapter running until the next", () => {
    expect(editsWith(untouched, sent(["One", 0], ["The Storm", 12], [" Dusk ", 20]))).toEqual({
      use: "automatic",
      edited: {
        lastsSeconds: 25,
        chapters: [
          { title: "One", startSeconds: 0, endSeconds: 12 },
          { title: "The Storm", startSeconds: 12, endSeconds: 20 },
          { title: "Dusk", startSeconds: 20, endSeconds: 25 },
        ],
      },
    });
  });

  it("takes the title beneath where one is empty, and none where no chapter starts there", () => {
    expect(
      editsWith(untouched, sent(["", 0], ["", 5]))?.edited?.chapters.map((one) => one.title),
    ).toEqual(["Chapter 1", null]);
  });

  it("keeps nothing where nothing differs, or the edits are given up", () => {
    const nothing = { use: "automatic", edited: null };

    expect(editsWith(untouched, sent(["Chapter 1", 0], ["", 10]))).toEqual(nothing);
    expect(editsWith(untouched, { use: "automatic", chapters: null })).toEqual(nothing);
  });

  it("starts the first chapter where the title does", () => {
    expect(editsWith(untouched, sent(["One", 7], ["Two", 9]))?.edited?.chapters[0]).toEqual({
      title: "One",
      startSeconds: 0,
      endSeconds: 9,
    });
  });

  it("refuses chapters out of order, together, or starting after the end", () => {
    expect(editsWith(untouched, sent(["One", 0], ["Two", 9], ["Three", 5]))).toBeNull();
    expect(editsWith(untouched, sent(["One", 0], ["Two", 0]))).toBeNull();
    expect(editsWith(untouched, sent(["One", 0], ["Two", 25]))).toBeNull();
  });

  it("does not check the end where the length is not known", () => {
    expect(
      editsWith({ beneath: [], lastsSeconds: 0 }, sent(["One", 0], ["Two", 90]))?.edited?.chapters,
    ).toHaveLength(2);
  });
});
