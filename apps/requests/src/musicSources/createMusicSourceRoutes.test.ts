import { describe, expect, it } from "vitest";
import { MUSIC_SOURCES_DEFAULTS } from "@ValenceContracts/schemas/MusicSources";
import type { MusicSourceKind, MusicSources } from "@ValenceContracts/schemas/MusicSources";
import { createMusicSourceRoutes } from "@ValenceRequests/musicSources/createMusicSourceRoutes";

/**
 * A store kept in memory.
 *
 * @returns The store.
 */
const aStore = () => {
  let kept: MusicSources = MUSIC_SOURCES_DEFAULTS;

  return {
    read: () => Promise.resolve(kept),
    write: (sources: MusicSources) => {
      kept = sources;

      return Promise.resolve(sources);
    },
  };
};

const HAS = () => Promise.resolve<MusicSourceKind[]>(["torrent", "usenet"]);

describe("createMusicSourceRoutes", () => {
  it("reads the orders, and the kinds of source there are to order", async () => {
    const routes = createMusicSourceRoutes(aStore(), HAS);
    const response = await routes.request("/music-sources");

    expect(await response.json()).toEqual({
      ...MUSIC_SOURCES_DEFAULTS,
      available: ["torrent", "usenet"],
    });
  });

  it("changes them", async () => {
    const routes = createMusicSourceRoutes(aStore(), HAS);
    const next = { songs: ["torrent", "usenet", "soulseek"], albums: null };
    const response = await routes.request("/music-sources", {
      method: "PUT",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(next),
    });

    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ ...next, available: ["torrent", "usenet"] });
    expect(await (await routes.request("/music-sources")).json()).toMatchObject(next);
  });

  it("refuses an order that leaves a kind out", async () => {
    const routes = createMusicSourceRoutes(aStore(), HAS);
    const response = await routes.request("/music-sources", {
      method: "PUT",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ songs: ["torrent"], albums: null }),
    });

    expect(response.status).toBe(400);
  });
});
