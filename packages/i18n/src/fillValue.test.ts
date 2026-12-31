import { describe, expect, it } from "vitest";
import { fillValue } from "@ValenceI18n/fillValue";
import { STOP_MARK } from "@ValenceI18n/STOP_MARK";

describe("fillValue", () => {
  it("writes a count the language’s way, and any other number as it is", () => {
    expect(fillValue(1200, undefined, "en", { interpolationkey: "count" })).toBe("1,200");
    expect(fillValue(2026, undefined, "en", { interpolationkey: "year" })).toBe("2026");
  });

  it("marks words that end a sentence, so the full stop after them can go", () => {
    expect(fillValue("Is it gone?", undefined, "en", { interpolationkey: "reason" })).toBe(
      `Is it gone?${STOP_MARK}`,
    );
    expect(fillValue("Gone", undefined, "en", { interpolationkey: "reason" })).toBe("Gone");
  });

  it("leaves a gap with nothing given as it is written", () => {
    expect(fillValue(undefined, undefined, "en", { interpolationkey: "said" })).toBe("{said}");
  });
});
