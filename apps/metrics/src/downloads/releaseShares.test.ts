import { describe, expect, it } from "vitest";
import { releaseShares } from "@ValenceMetrics/downloads/releaseShares";

describe("releaseShares", () => {
  it("gives each release its share of the downloads, in the order given", () => {
    const rows = releaseShares([
      { tag: "v1.1.0", downloads: 25, publishedAt: null },
      { tag: "v1.0.0", downloads: 75, publishedAt: null },
    ]);

    expect(rows.map((row) => [row.label, row.share])).toEqual([
      ["v1.1.0", 0.25],
      ["v1.0.0", 0.75],
    ]);
  });

  it("has nothing to show where no release has been downloaded", () => {
    expect(releaseShares([{ tag: "v1.0.0", downloads: 0, publishedAt: null }])).toEqual([]);
    expect(releaseShares([])).toEqual([]);
  });
});
