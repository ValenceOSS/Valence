import { describe, expect, it } from "vitest";
import { aMediaSummary } from "@ValenceClient/testing/aMediaSummary";
import { eachOnce } from "@ValenceClient/library/eachOnce";

const ONE = aMediaSummary({ id: "00000000-0000-4000-8000-000000000001", title: "One" });

const TWO = aMediaSummary({ id: "00000000-0000-4000-8000-000000000002", title: "Two" });

describe("eachOnce", () => {
  it("keeps each thing once, where it first appeared", () => {
    expect(eachOnce([ONE, TWO, ONE]).map((media) => media.title)).toEqual(["One", "Two"]);
  });

  it("gives nothing back for nothing", () => {
    expect(eachOnce([])).toEqual([]);
  });
});
