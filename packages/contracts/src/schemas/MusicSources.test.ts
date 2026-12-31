import { describe, expect, it } from "vitest";
import { MusicSourcesSchema } from "@ValenceContracts/schemas/MusicSources";

describe("MusicSourcesSchema", () => {
  it("takes every kind of source once, in any order", () => {
    expect(
      MusicSourcesSchema.safeParse({ songs: ["usenet", "soulseek", "torrent"], albums: null })
        .success,
    ).toBe(true);
  });

  it("refuses an order missing a kind, or naming one twice", () => {
    expect(
      MusicSourcesSchema.safeParse({ songs: ["soulseek", "torrent"], albums: null }).success,
    ).toBe(false);
    expect(
      MusicSourcesSchema.safeParse({ songs: ["soulseek", "torrent", "torrent"], albums: null })
        .success,
    ).toBe(false);
  });
});
