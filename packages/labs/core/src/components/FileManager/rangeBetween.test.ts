import { describe, expect, it } from "vitest";
import { rangeBetween } from "@ValenceLabs/core/components/FileManager/rangeBetween";

describe("rangeBetween", () => {
  it("takes everything between two ids, either way round", () => {
    expect(rangeBetween(["a", "b", "c", "d"], "b", "d")).toEqual(["b", "c", "d"]);
    expect(rangeBetween(["a", "b", "c", "d"], "c", "a")).toEqual(["a", "b", "c"]);
  });

  it("takes only the end where the start has gone", () => {
    expect(rangeBetween(["a", "b"], "z", "b")).toEqual(["b"]);
  });
});
