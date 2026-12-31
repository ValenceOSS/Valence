import { describe, expect, it } from "vitest";
import { takesSongRequests } from "@ValenceContracts/functions/takesSongRequests";

const HANDED_OFF = {
  appId: "6ba7b810-9dad-11d1-80b4-00c04fd430c8",
  rootFolderPath: "/music",
  qualityProfileId: 1,
  metadataProfileId: null,
  searchesOnAdd: true,
};

describe("takesSongRequests", () => {
  it("takes songs into a music library that takes requests and fetches them itself", () => {
    expect(takesSongRequests({ kind: "music", takesRequests: true, fulfilment: null })).toBe(true);
    expect(takesSongRequests({ kind: "music", takesRequests: true })).toBe(true);
  });

  it("takes none where the library takes no requests, hands them off, or is not music", () => {
    expect(takesSongRequests({ kind: "music", takesRequests: false, fulfilment: null })).toBe(
      false,
    );
    expect(takesSongRequests({ kind: "music", takesRequests: true, fulfilment: HANDED_OFF })).toBe(
      false,
    );
    expect(takesSongRequests({ kind: "movies", takesRequests: true, fulfilment: null })).toBe(
      false,
    );
  });
});
