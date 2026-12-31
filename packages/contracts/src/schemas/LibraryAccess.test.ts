import { describe, expect, it } from "vitest";
import { describeCeiling, wouldLeaveNothing } from "@ValenceContracts/schemas/LibraryAccess";

const FILMS = "2b6f0cc9-04f0-4f26-9f1a-1d5b2ea92d9f";
const SHOWS = "3f2504e0-4f89-41d3-9a0c-0305e82c3301";

const shelf = (id: string, mayView: boolean) => ({
  id,
  name: id,
  mayView,
  maximumAge: null,
  allowsUnrated: false,
});

describe("taking away the last one", () => {
  it("says so when nothing would be left", () => {
    expect(wouldLeaveNothing([shelf(FILMS, true), shelf(SHOWS, false)], FILMS)).toBe(true);
  });

  it("says nothing where another remains", () => {
    expect(wouldLeaveNothing([shelf(FILMS, true), shelf(SHOWS, true)], FILMS)).toBe(false);
  });

  it("says nothing where the one being taken away was already gone", () => {
    expect(wouldLeaveNothing([shelf(FILMS, false), shelf(SHOWS, false)], FILMS)).toBe(false);
  });

  it("says nothing about a library that is not theirs to lose", () => {
    expect(wouldLeaveNothing([shelf(SHOWS, true)], FILMS)).toBe(false);
  });
});

describe("how a ceiling reads", () => {
  it("says plainly when there is none", () => {
    expect(describeCeiling(null)).toBe("No age limit");
  });

  it("writes out the strictest one rather than leaving a zero to look like nothing", () => {
    expect(describeCeiling(0)).toBe("Suitable for all");
  });

  it("names the age otherwise", () => {
    expect(describeCeiling(12)).toBe("Up to 12");
    expect(describeCeiling(18)).toBe("Up to 18");
  });
});
