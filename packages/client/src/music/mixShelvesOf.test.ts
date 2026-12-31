import { describe, expect, it } from "vitest";
import { mixShelvesOf } from "@ValenceClient/music/mixShelvesOf";
import type { MixKind } from "@ValenceContracts/schemas/MusicMix";

const aMix = (id: string, kind: MixKind) => ({ id, kind });

describe("mixShelvesOf", () => {
  it("shelves the mixes made for a profile, in the order they matter, apart from its top mixes and stations", () => {
    const shelves = mixShelvesOf([
      aMix("rediscover", "rediscover"),
      aMix("genre", "genre"),
      aMix("daily", "daily"),
      aMix("radio", "radio"),
      aMix("decade", "decade"),
      aMix("station", "station"),
      aMix("blend", "blend"),
      aMix("unplayed", "unplayed"),
      aMix("best-of", "bestOf"),
    ]);

    expect(shelves.madeFor.map((mix) => mix.id)).toEqual(["daily", "blend", "rediscover"]);
    expect(shelves.top.map((mix) => mix.id)).toEqual(["genre", "decade", "unplayed", "best-of"]);
    expect(shelves.stations.map((mix) => mix.id)).toEqual(["radio", "station"]);
  });
});
