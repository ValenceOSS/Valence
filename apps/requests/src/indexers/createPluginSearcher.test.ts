import { describe, expect, it, vi } from "vitest";
import type { JsonValue } from "@ValenceContracts/schemas/JsonValue";
import { IndexerFailure } from "@ValenceRequests/indexers/IndexerFailure";
import { createPluginSearcher } from "@ValenceRequests/indexers/createPluginSearcher";

const CLIENT = {
  id: "6f1c3c43-3a8e-4f5b-9f39-2f9f0d6c1a11",
  name: "Soulseek",
  priority: 25,
  plugin: { id: "soulseek", clientId: "slskd", protocol: "soulseek" as const },
};

const aChannel = (value: JsonValue) => ({
  call: vi.fn(() => Promise.resolve({ value, linkHosts: [] })),
});

describe("searching a client that finds its own releases", () => {
  it("asks it for an album, and reads what it found as releases named for it", async () => {
    const channel = aChannel({
      releases: [
        {
          ref: "user/Music/Björk - Homogenic (1997) [FLAC]",
          title: "Björk - Homogenic (1997) [FLAC]",
          sizeBytes: 300_000_000,
          files: 10,
          sources: 3,
        },
      ],
    });

    const found = await createPluginSearcher(CLIENT, channel).search({
      query: "",
      mode: "music",
      artist: "Björk",
      album: "Homogenic",
    });

    expect(channel.call).toHaveBeenCalledWith("soulseek", "slskd", "search", {
      mode: "music",
      query: "",
      artist: "Björk",
      album: "Homogenic",
      track: null,
    });
    expect(found).toEqual([
      expect.objectContaining({
        title: "Björk - Homogenic (1997) [FLAC]",
        indexerId: CLIENT.id,
        indexerName: "Soulseek",
        protocol: "soulseek",
        sizeBytes: 300_000_000,
        seeders: 3,
        downloadUrl: "user/Music/Björk - Homogenic (1997) [FLAC]",
        categories: [3000],
      }),
    ]);
  });

  it("never asks it for a film or an episode", async () => {
    const channel = aChannel({ releases: [] });

    expect(
      await createPluginSearcher(CLIENT, channel).search({ query: "Arrival", mode: "movie" }),
    ).toEqual([]);
    expect(channel.call).not.toHaveBeenCalled();
  });

  it("never asks it for the newest releases, which it has no list of", async () => {
    const channel = aChannel({ releases: [] });

    expect(
      await createPluginSearcher(CLIENT, channel).search({ query: "", mode: "search" }),
    ).toEqual([]);
    expect(channel.call).not.toHaveBeenCalled();
  });

  it("fails as an indexer would where the plugin refuses or answers nonsense", async () => {
    await expect(
      createPluginSearcher(
        CLIENT,
        aChannel({ refused: { reason: "notSetUp", message: null } }),
      ).search({ query: "Homogenic", mode: "search" }),
    ).rejects.toBeInstanceOf(IndexerFailure);
    await expect(
      createPluginSearcher(CLIENT, aChannel({ releases: "lots" })).search({
        query: "Homogenic",
        mode: "search",
      }),
    ).rejects.toBeInstanceOf(IndexerFailure);
  });
});
