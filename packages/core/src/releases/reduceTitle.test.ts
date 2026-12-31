import { describe, expect, it } from "vitest";
import { reduceTitle } from "@ValenceCore/releases/reduceTitle";

describe("reduceTitle", () => {
  it("keeps only what two spellings of a title share", () => {
    expect(reduceTitle("The Office (2005)")).toBe("office");
    expect(reduceTitle("Law & Order: Special Victims Unit")).toBe(
      "law and order special victims unit",
    );
    expect(reduceTitle("Amélie")).toBe("amelie");
  });
  it("reads & and + alike as and, and every kind of apostrophe and dash alike", () => {
    expect(reduceTitle("Rock & Roll")).toBe(reduceTitle("Rock and Roll"));
    expect(reduceTitle("Rock + Roll")).toBe(reduceTitle("Rock and Roll"));
    expect(reduceTitle("Don‘t Stop´")).toBe(reduceTitle("Don't Stop"));
    expect(reduceTitle("Up‐Town - Funk")).toBe(reduceTitle("Up-Town Funk"));
  });
});
