import { describe, expect, it } from "vitest";
import { nameOfUnreadable } from "@ValenceScreens/components/AdminArea/components/MediaPanel/nameOfUnreadable";

const FILE = {
  path: "/films/Broken (2026)/Broken (2026).mkv",
  libraryId: "films",
  libraryName: "Films",
  reason: { code: null, message: "No.", values: {} },
  atMs: 1,
  isFolder: false,
  sizeBytes: null,
};

describe("nameOfUnreadable", () => {
  it("names a file after the folder it sits in", () => {
    expect(nameOfUnreadable(FILE, "/films")).toBe("Broken (2026)");
  });

  it("names a file sitting in the library itself after the file, without its extension", () => {
    expect(nameOfUnreadable({ ...FILE, path: "/films/Loose.mkv" }, "/films")).toBe("Loose");
  });

  it("names a folder after itself", () => {
    expect(
      nameOfUnreadable({ ...FILE, path: "/films/Author/Locked Book", isFolder: true }, "/films"),
    ).toBe("Locked Book");
  });
});
