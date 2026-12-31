import { describe, expect, it } from "vitest";
import { LIBRARY_PARTS, LIBRARY_PARTS_BY_KIND } from "@ValenceContracts/schemas/LibraryPart";

describe("LIBRARY_PARTS_BY_KIND", () => {
  it("offers every part to some kind of library", () => {
    const offered = new Set(Object.values(LIBRARY_PARTS_BY_KIND).flat());

    expect([...offered].sort()).toEqual([...LIBRARY_PARTS].sort());
  });
});
