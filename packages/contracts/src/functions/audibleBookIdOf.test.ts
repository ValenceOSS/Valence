import { describe, expect, it } from "vitest";
import { asinOfBookId } from "@ValenceContracts/functions/asinOfBookId";
import { audibleBookIdOf } from "@ValenceContracts/functions/audibleBookIdOf";

describe("audibleBookIdOf", () => {
  it("lists a book by its Audible id", () => {
    expect(audibleBookIdOf("B08G9PRS1K")).toBe("asin:B08G9PRS1K");
  });

  it("is read back by asinOfBookId", () => {
    expect(asinOfBookId(audibleBookIdOf("B08G9PRS1K"))).toBe("B08G9PRS1K");
  });
});
