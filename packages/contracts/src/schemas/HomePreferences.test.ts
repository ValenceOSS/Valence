import { describe, expect, it } from "vitest";
import {
  HomePreferencesChangeSchema,
  HomePreferencesSchema,
} from "@ValenceContracts/schemas/HomePreferences";

describe("HomePreferences", () => {
  it("reads an answer that leaves nothing out as leaving nothing out", () => {
    expect(HomePreferencesSchema.parse({})).toEqual({
      leftOutLibraryIds: [],
      leftOutGenres: [],
      leftOutSections: [],
    });
  });

  it("takes a change of only one list", () => {
    expect(HomePreferencesChangeSchema.parse({ leftOutGenres: [" Drama "] })).toEqual({
      leftOutGenres: ["Drama"],
    });
  });

  it("reads a section it does not know yet, from a newer server, without failing", () => {
    expect(HomePreferencesSchema.parse({ leftOutSections: ["podcasts"] }).leftOutSections).toEqual([
      "podcasts",
    ]);
  });
});
