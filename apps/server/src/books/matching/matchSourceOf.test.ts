import { describe, expect, it } from "vitest";
import { matchSourceOf } from "@ValenceServer/books/matching/matchSourceOf";

describe("matchSourceOf", () => {
  it("names the catalogue a kept id is from", () => {
    expect(matchSourceOf("audible:B08GB2RLKM")).toBe("audible");
    expect(matchSourceOf("hardcover:123")).toBe("hardcover");
    expect(matchSourceOf("openlibrary:OL1W")).toBe("openlibrary");
  });

  it("names none for a book matched to nothing", () => {
    expect(matchSourceOf(null)).toBeNull();
    expect(matchSourceOf("tmdb:1")).toBeNull();
  });
});
