import { describe, expect, it } from "vitest";
import { homeQueries } from "./homeQueries";

describe("homeQueries", () => {
  it("asks nothing where it is not wanted", () => {
    expect(homeQueries.preferences(false).enabled).toBe(false);
  });
});
