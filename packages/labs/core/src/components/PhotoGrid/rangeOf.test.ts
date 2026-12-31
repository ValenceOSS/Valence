import { describe, expect, it } from "vitest";
import { rangeOf } from "@ValenceLabs/core/components/PhotoGrid/rangeOf";

describe("rangeOf", () => {
  it("takes everything between two ids in either direction", () => {
    expect(rangeOf(["a", "b", "c", "d"], "c", "a")).toEqual(["a", "b", "c"]);
  });

  it("takes only the target when the start is unknown", () => {
    expect(rangeOf(["a", "b"], "x", "b")).toEqual(["b"]);
  });
});
