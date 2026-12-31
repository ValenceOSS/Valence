import { describe, expect, it } from "vitest";
import { describeScanKind } from "@ValenceScreens/components/AdminArea/describeScanKind";

describe("describeScanKind", () => {
  it("names a scan this page started", () => {
    expect(describeScanKind("scan", "Films")).toBe("Scanning Films");
  });

  it("names a scan picked up from the server after a reload", () => {
    expect(describeScanKind("library.scan", "Films")).toBe("Scanning Films");
  });

  it("tells a forced read apart from an ordinary scan", () => {
    expect(describeScanKind("rescan", "Films")).toBe("Rescanning every file in Films");
  });

  it("names the re-read a correction sets off", () => {
    expect(describeScanKind("library.readAgain", "Shows")).toBe(
      "Rescanning corrected files in Shows",
    );
  });

  it("names the clearing of parts of a library", () => {
    expect(describeScanKind("library.clearParts", "Films")).toBe("Clearing parts of Films");
  });

  it("says work is happening rather than guessing at a kind it does not know", () => {
    expect(describeScanKind("plugin.somethingNew", "Shows")).toBe("Working on Shows");
  });
});
