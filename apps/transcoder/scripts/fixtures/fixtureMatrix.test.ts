import { describe, expect, it } from "vitest";
import { FIXTURES } from "@ValenceTranscoder/fixtures/fixtureMatrix";

describe("FIXTURES", () => {
  it("covers both codecs that can carry an open GOP", () => {
    const openCodecs = new Set(
      FIXTURES.filter((fixture) => fixture.video.gop === "open").map(
        (fixture) => fixture.video.codec,
      ),
    );

    expect(openCodecs.has("h264")).toBe(true);
    expect(openCodecs.has("hevc")).toBe(true);
  });

  it("covers every audio codec the support matrix claims", () => {
    const codecs = new Set(FIXTURES.map((fixture) => fixture.audio.codec));

    for (const codec of ["aac", "ac3", "eac3", "truehd", "dts", "opus", "flac"] as const) {
      expect(codecs.has(codec)).toBe(true);
    }
  });
});
