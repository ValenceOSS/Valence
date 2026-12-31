import { describe, expect, it } from "vitest";
import { PreTranscodingSettingsSchema } from "@ValenceContracts/schemas/PreTranscoding";

describe("PreTranscodingSettingsSchema", () => {
  it("refuses an hour that is not on a clock", () => {
    expect(() => PreTranscodingSettingsSchema.parse({ windowStartHour: 24 })).toThrow();
  });

  it("holds a ladder of at least one rung and at most six", () => {
    expect(() => PreTranscodingSettingsSchema.parse({ targets: [] })).toThrow();
    expect(() =>
      PreTranscodingSettingsSchema.parse({ targets: Array.from({ length: 7 }, () => ({})) }),
    ).toThrow();
    expect(
      PreTranscodingSettingsSchema.parse({ targets: [{}, { quality: "720p" }] }).targets.map(
        (target) => target.quality,
      ),
    ).toEqual(["1080p", "720p"]);
  });
});
