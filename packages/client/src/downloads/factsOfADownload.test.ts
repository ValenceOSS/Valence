import { describe, expect, it } from "vitest";
import { formatBytes } from "@ValenceCore/functions/formatBytes";
import { factsOfADownload } from "@ValenceClient/downloads/factsOfADownload";

describe("factsOfADownload", () => {
  it("says the quality, the size and how long it runs, from the file on this device", () => {
    expect(
      factsOfADownload(
        { quality: "720p", sizeBytes: 1 },
        { quality: "1080p", ofBytes: 4_000_000_000, durationSeconds: 6960 },
      ),
    ).toEqual(["1080p", formatBytes(4_000_000_000), "1h 56m"]);
  });

  it("reads the server’s record where the device has no file", () => {
    expect(factsOfADownload({ quality: "2160p", sizeBytes: 2_000_000_000 }, null)).toEqual([
      "4K",
      formatBytes(2_000_000_000),
    ]);
  });

  it("calls a full-quality copy the original, and leaves out what is not known yet", () => {
    expect(factsOfADownload({ quality: "original", sizeBytes: null }, null)).toEqual(["Original"]);
  });
});
