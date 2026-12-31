import { describe, expect, it } from "vitest";
import { sortEntries } from "@ValenceLabs/core/components/FileManager/sortEntries";
import type { FileEntry } from "@ValenceLabs/core/components/FileManager/FileManager.types";

const entries: FileEntry[] = [
  { id: "b", name: "Episode 10.mkv", kind: "video", sizeBytes: 30, changedAt: 1 },
  { id: "a", name: "Episode 2.mkv", kind: "video", sizeBytes: 10, changedAt: 3 },
  { id: "f", name: "Extras", kind: "folder" },
];

describe("sortEntries", () => {
  it("puts folders first, then names in the order a person counts", () => {
    expect(sortEntries(entries, { by: "name", descending: false }).map((e) => e.id)).toEqual([
      "f",
      "a",
      "b",
    ]);
  });

  it("orders by size, largest first when descending, keeping folders first", () => {
    expect(sortEntries(entries, { by: "size", descending: true }).map((e) => e.id)).toEqual([
      "f",
      "b",
      "a",
    ]);
  });

  it("orders by when they changed", () => {
    expect(sortEntries(entries, { by: "changed", descending: false }).map((e) => e.id)).toEqual([
      "f",
      "b",
      "a",
    ]);
  });
});
