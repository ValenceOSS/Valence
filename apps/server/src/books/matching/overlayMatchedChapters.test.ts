import { describe, expect, it } from "vitest";
import { overlayMatchedChapters } from "@ValenceServer/books/matching/overlayMatchedChapters";

const chapter = (title: string, startSeconds: number, endSeconds: number) => ({
  title,
  startSeconds,
  endSeconds,
});

describe("overlayMatchedChapters", () => {
  it("names each file after its chapter where each file holds one", () => {
    const files = [
      { title: "Track 1", durationSeconds: 600, marks: [] },
      { title: "Track 2", durationSeconds: 900, marks: [] },
    ];

    expect(
      overlayMatchedChapters(files, [chapter("Opening", 0, 600), chapter("The Road", 600, 1500)]),
    ).toEqual([
      { title: "Opening", durationSeconds: 600, marks: [] },
      { title: "The Road", durationSeconds: 900, marks: [] },
    ]);
  });

  it("marks the chapters inside one long file, timed from its start", () => {
    const files = [{ title: "Book", durationSeconds: 1500, marks: [chapter("Old", 0, 1500)] }];

    expect(
      overlayMatchedChapters(files, [chapter("One", 0, 500), chapter("Two", 500, 1500)])[0]?.marks,
    ).toEqual([chapter("One", 0, 500), chapter("Two", 500, 1500)]);
  });

  it("times a chapter inside a later file from that file’s own start", () => {
    const files = [
      { title: "Part 1", durationSeconds: 1000, marks: [] },
      { title: "Part 2", durationSeconds: 1000, marks: [] },
    ];
    const laid = overlayMatchedChapters(files, [
      chapter("A", 0, 400),
      chapter("B", 400, 1300),
      chapter("C", 1300, 2000),
    ]);

    expect(laid[1]?.marks).toEqual([
      { ...chapter("B", 0, 300), continues: true },
      chapter("C", 300, 1000),
    ]);
    expect(laid[0]?.title).toBe("Part 1");
  });

  it("carries a chapter on through every file it runs over", () => {
    const files = [1, 2, 3].map((at) => ({
      title: `Track ${at.toString()}`,
      durationSeconds: 100,
      marks: [],
    }));

    expect(
      overlayMatchedChapters(files, [chapter("All of it", 0, 300)]).map((file) => file.marks),
    ).toEqual([
      [chapter("All of it", 0, 100)],
      [{ ...chapter("All of it", 0, 100), continues: true }],
      [{ ...chapter("All of it", 0, 100), continues: true }],
    ]);
  });

  it("leaves files alone that no longer last as long as the chapters, as another edition would", () => {
    const files = [{ title: "Book", durationSeconds: 3000, marks: [chapter("Own", 0, 3000)] }];

    expect(
      overlayMatchedChapters(files, [chapter("One", 0, 500), chapter("Two", 500, 1500)]),
    ).toEqual(files);
  });

  it("leaves the files alone where nothing was matched", () => {
    const files = [{ title: "Track 1", durationSeconds: 60, marks: [] }];

    expect(overlayMatchedChapters(files, [])).toEqual(files);
  });
});
