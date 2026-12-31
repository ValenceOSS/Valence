import { describe, expect, it } from "vitest";
import { ReencodeRequestSchema, ReencodeSchema } from "@ValenceContracts/schemas/Reencode";

const mediaId = "3f2504e0-4f89-41d3-9a0c-0305e82c3301";

const validReencode = {
  id: "3f2504e0-4f89-41d3-9a0c-0305e82c3302",
  mediaId,
  libraryId: "3f2504e0-4f89-41d3-9a0c-0305e82c3303",
  title: "Harry Potter and the Prisoner of Azkaban",
  seriesTitle: null,
  mode: "replace",
  state: "awaitingReview",
  quality: "1080p",
  videoCodec: "hevc",
  audio: "keep",
  durationSeconds: 8520,
  originalSizeBytes: 70_000_000_000,
  estimatedBytes: 6_000_000_000,
  producedBytes: 5_600_000_000,
  progress: 1,
  bytesPerSecond: null,
  failure: null,
  askedAt: "2026-09-18T22:00:00.000Z",
  startedAt: "2026-09-18T22:01:00.000Z",
  encodedAt: "2026-09-18T23:40:00.000Z",
  reviewedAt: null,
};

describe("ReencodeRequestSchema", () => {
  it("refuses a bitrate ceiling too low to be a picture", () => {
    expect(() =>
      ReencodeRequestSchema.parse({
        mediaIds: [mediaId],
        mode: "keep",
        quality: "1080p",
        videoCodec: "h264",
        audio: "keep",
        maxBitrateKbps: 10,
      }),
    ).toThrow();
  });
});

describe("ReencodeSchema", () => {
  it("counts an encode nobody says the origin of as one an administrator asked for", () => {
    expect(ReencodeSchema.parse(validReencode).origin).toBe("admin");
    expect(ReencodeSchema.parse({ ...validReencode, origin: "preTranscode" }).origin).toBe(
      "preTranscode",
    );
  });
});
