import { describe, expect, it } from "vitest";
import {
  FiledOriginsSchema,
  MediaOriginsRequestSchema,
} from "@ValenceContracts/schemas/MediaOrigin";

describe("MediaOriginsRequestSchema", () => {
  it("asks of at least one path and no more than five hundred", () => {
    expect(MediaOriginsRequestSchema.safeParse({ paths: [] }).success).toBe(false);
    expect(
      MediaOriginsRequestSchema.safeParse({ paths: Array.from({ length: 501 }, () => "/a") })
        .success,
    ).toBe(false);
    expect(MediaOriginsRequestSchema.safeParse({ paths: ["/a.mkv"] }).success).toBe(true);
  });
});

describe("FiledOriginsSchema", () => {
  it("takes only what the requests service files: downloads and hand-offs", () => {
    expect(
      FiledOriginsSchema.safeParse({ filed: { "/a.mkv": { source: "download", via: "SAB" } } })
        .success,
    ).toBe(true);
    expect(
      FiledOriginsSchema.safeParse({ filed: { "/a.mkv": { source: "upload", via: null } } })
        .success,
    ).toBe(false);
  });
});
