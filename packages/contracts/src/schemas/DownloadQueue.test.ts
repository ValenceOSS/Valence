import { describe, expect, it } from "vitest";
import { DownloadRemovalSchema, ReleaseSendSchema } from "@ValenceContracts/schemas/DownloadQueue";

describe("ReleaseSendSchema", () => {
  it("takes a release without its size", () => {
    expect(
      ReleaseSendSchema.parse({
        indexerId: "0f8fad5b-d9cb-469f-a165-70867728950e",
        url: "magnet:?xt=urn:btih:abc",
        title: " Dune ",
        protocol: "torrent",
        libraryKind: "movies",
      }),
    ).toEqual({
      indexerId: "0f8fad5b-d9cb-469f-a165-70867728950e",
      url: "magnet:?xt=urn:btih:abc",
      title: "Dune",
      protocol: "torrent",
      libraryKind: "movies",
      sizeBytes: null,
      indexerName: null,
      minimumSeedSeconds: null,
      minimumRatio: null,
      library: null,
    });
  });
});

describe("DownloadRemovalSchema", () => {
  it("keeps what was downloaded unless told otherwise", () => {
    expect(DownloadRemovalSchema.parse({})).toEqual({ deleteData: false });
  });
});
