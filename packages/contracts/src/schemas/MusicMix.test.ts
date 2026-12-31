import { describe, expect, it } from "vitest";
import { MusicMixListSchema } from "@ValenceContracts/schemas/MusicMix";

const SUMMARY = {
  id: "decade-2020",
  kind: "decade",
  title: "2020s Mix",
  detail: "Music from the 2020s",
  trackCount: 30,
  coverAlbumIds: ["00000000-0000-4000-8000-00000000a1b1"],
};

describe("MusicMix", () => {
  it("reads a mix as the server lists it", () => {
    expect(MusicMixListSchema.parse({ mixes: [SUMMARY] })).toEqual({
      mixes: [{ ...SUMMARY, faces: [], coverUrls: [] }],
    });
  });
});
