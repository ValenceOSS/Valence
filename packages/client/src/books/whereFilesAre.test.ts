import { describe, expect, it } from "vitest";
import { whereFilesAre } from "@ValenceClient/books/whereFilesAre";

describe("whereFilesAre", () => {
  it("says nothing where nothing is known", () => {
    expect(whereFilesAre([])).toEqual([]);
  });

  it("gives the path of a book that is one file", () => {
    expect(whereFilesAre(["Dennis E. Taylor/Bobiverse/We Are Legion.m4b"])).toEqual([
      "Dennis E. Taylor/Bobiverse/We Are Legion.m4b",
    ]);
  });

  it("gives the folder holding a book of several files, and how many there are", () => {
    expect(whereFilesAre(["Taylor/Heaven’s River/01.mp3", "Taylor/Heaven’s River/02.mp3"])).toEqual(
      ["Taylor/Heaven’s River", "2 files"],
    );
  });

  it("gives the folder holding them all where the files are split into folders of their own", () => {
    expect(
      whereFilesAre([
        "Taylor/Outland/CD1/01.mp3",
        "Taylor/Outland/CD2/01.mp3",
        "Taylor/Outland/CD2/02.mp3",
      ]),
    ).toEqual(["Taylor/Outland", "3 files"]);
  });

  it("gives only how many there are where the files share no folder", () => {
    expect(whereFilesAre(["one.mp3", "two.mp3"])).toEqual(["2 files"]);
  });
});
