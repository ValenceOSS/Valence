import { existsSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { HOME_FEATURES } from "@ValenceLanding/components/HomePage/components/HomeFeatures/HOME_FEATURES";
import { STILL_WIDTHS } from "@ValenceLanding/components/HomePage/components/HomeFeatures/components/FeatureStage/components/FeatureStill/STILL_WIDTHS";
import { stillPathOf } from "@ValenceLanding/components/HomePage/components/HomeFeatures/components/FeatureStage/components/FeatureStill/stillPathOf";

describe("stillPathOf", () => {
  it("names a picture by what it shows, its theme and its width", () => {
    expect(stillPathOf("music", "dark", 960)).toBe("/features/music-dark-960.avif");
  });

  it("has a picture drawn for every kind, theme and width", () => {
    const missing = HOME_FEATURES.flatMap(({ id }) =>
      (["light", "dark"] as const).flatMap((theme) => [
        ...STILL_WIDTHS.map((width) => stillPathOf(id, theme, width)),
        stillPathOf(id, theme, 960, "webp"),
      ]),
    ).filter((path) => !existsSync(join("public", path)));

    expect(missing).toEqual([]);
  });
});
