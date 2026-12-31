import { describe, expect, it } from "vitest";
import { fieldsIn } from "@ValenceServer/books/matching/fieldsIn";

describe("fieldsIn", () => {
  it("reads the fields kept, leaving out any it does not know", () => {
    expect([...fieldsIn(["title", "nonsense", "narrators"])]).toEqual(["title", "narrators"]);
  });

  it("reads nothing kept as no fields", () => {
    expect(fieldsIn(null).size).toBe(0);
    expect(fieldsIn("title").size).toBe(0);
  });
});
