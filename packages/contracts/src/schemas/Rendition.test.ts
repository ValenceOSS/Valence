import { describe, expect, it } from "vitest";
import { RenditionSchema } from "@ValenceContracts/schemas/Rendition";

const validRendition = {
  id: "3f2504e0-4f89-41d3-9a0c-0305e82c3301",
  mediaItemId: "3f2504e0-4f89-41d3-9a0c-0305e82c3302",
  kind: "pinned",
  label: "1080p HEVC",
  quality: "1080p",
  sizeBytes: 6_000_000_000,
  container: "mkv",
  durationSeconds: 7200,
  bitrateKbps: 6000,
  videoCodec: "hevc",
  videoRange: "SDR",
  width: 1920,
  height: 1080,
  audioStreams: [{ index: 1, codec: "eac3", channels: 6, language: "eng", isAtmos: false }],
  subtitleStreams: [],
  createdAt: "2026-09-18T22:00:00.000Z",
};

describe("RenditionSchema", () => {
  it("names the file a rendition was written to, and nothing where an older server did not say", () => {
    expect(RenditionSchema.parse(validRendition).fileName).toBe("");
    expect(
      RenditionSchema.parse({ ...validRendition, fileName: "Arrival - 1080p H264.valence.mp4" })
        .fileName,
    ).toBe("Arrival - 1080p H264.valence.mp4");
  });
});
