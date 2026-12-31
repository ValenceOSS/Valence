import { describe, expect, it } from "vitest";
import { folderOfUnreadable } from "@ValenceScreens/components/AdminArea/components/MediaPanel/folderOfUnreadable";

const FILE = {
  path: "/books/Locked/Chapter 1.mp3",
  libraryId: "books",
  libraryName: "Audiobooks",
  reason: { code: null, message: "No.", values: {} },
  atMs: 1,
  isFolder: false,
  sizeBytes: null,
};

describe("folderOfUnreadable", () => {
  it("opens onto the folder a file is in", () => {
    expect(folderOfUnreadable(FILE)).toBe("/books/Locked");
  });

  it("opens onto a folder itself", () => {
    expect(folderOfUnreadable({ ...FILE, path: "/books/Locked", isFolder: true })).toBe(
      "/books/Locked",
    );
  });
});
