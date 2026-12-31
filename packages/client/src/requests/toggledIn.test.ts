import { describe, expect, it } from "vitest";
import { toggledIn } from "@ValenceClient/requests/toggledIn";

describe("toggledIn", () => {
  it("puts a key in that was out, and takes one out that was in, leaving the set given alone", () => {
    const before = new Set(["a"]);

    expect([...toggledIn(before, "b")]).toEqual(["a", "b"]);
    expect([...toggledIn(before, "a")]).toEqual([]);
    expect([...before]).toEqual(["a"]);
  });
});
