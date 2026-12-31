import { describe, expect, it } from "vitest";
import { columnsFor } from "@ValenceLabs/core/components/PhotoGrid/columnsFor";

describe("columnsFor", () => {
  it("fits as many tiles across as the width allows", () => {
    expect(columnsFor(946, 150)).toBe(6);
  });

  it("keeps at least three and at most eight", () => {
    expect(columnsFor(200, 150)).toBe(3);
    expect(columnsFor(4000, 150)).toBe(8);
  });
});
