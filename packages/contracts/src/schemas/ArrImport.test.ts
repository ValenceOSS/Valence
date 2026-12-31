import { describe, expect, it } from "vitest";
import {
  ArrImportAskSchema,
  ArrWantedBatchSchema,
  ArrWantedSchema,
} from "@ValenceContracts/schemas/ArrImport";

const A_WANTED = {
  key: "radarr:603",
  kind: "film",
  tmdbId: 603,
  tvdbId: null,
  musicBrainzId: null,
  title: "The Matrix",
  seasons: null,
  libraryId: null,
  profileId: null,
  isApproved: true,
  requester: null,
};

describe("ArrImportAskSchema", () => {
  it("fills in what an admin need not say, and tidies what they typed", () => {
    expect(
      ArrImportAskSchema.parse({
        sources: [{ kind: "radarr", url: " http://radarr:7878 ", apiKey: " key " }],
      }),
    ).toEqual({
      sources: [{ kind: "radarr", url: "http://radarr:7878", apiKey: "key" }],
      pathMappings: [],
      secrets: {},
      choices: {},
    });
  });
});

describe("ArrWantedSchema", () => {
  it("reads something to ask for, and refuses a batch of none or too many", () => {
    expect(ArrWantedSchema.parse(A_WANTED)).toEqual(A_WANTED);
    expect(ArrWantedBatchSchema.safeParse({ items: [] }).success).toBe(false);
    expect(
      ArrWantedBatchSchema.safeParse({ items: Array.from({ length: 26 }, () => A_WANTED) }).success,
    ).toBe(false);
  });
});
