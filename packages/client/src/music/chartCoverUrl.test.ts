import { describe, expect, it } from "vitest";
import { chartCoverUrl } from "@ValenceClient/music/chartCoverUrl";

describe("chartCoverUrl", () => {
  it("reads a country’s cover by its code, and the world’s without one", () => {
    expect(chartCoverUrl("NG")).toBe("/api/music/editors/flags/NG");
    expect(chartCoverUrl(null)).toBe("/api/music/editors/flags/GL");
  });
});
