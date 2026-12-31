import { describe, expect, it } from "vitest";
import { asinOfBookId } from "@ValenceContracts/functions/asinOfBookId";

describe("asinOfBookId", () => {
  it("reads the Audible id of a book listed from Audible", () => {
    expect(asinOfBookId("asin:B08G9PRS1K")).toBe("B08G9PRS1K");
  });

  it("reads one written in lower case", () => {
    expect(asinOfBookId("asin:b08g9prs1k")).toBe("B08G9PRS1K");
  });

  it("finds none in an Open Library number", () => {
    expect(asinOfBookId("1234567")).toBeNull();
  });

  it("finds none in something that is not an Audible id", () => {
    expect(asinOfBookId("asin:short")).toBeNull();
    expect(asinOfBookId("hardcover:12")).toBeNull();
  });
});
