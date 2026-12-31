import { describe, expect, it } from "vitest";
import {
  IndexerChangeSchema,
  IndexerDraftSchema,
  IndexerSchema,
  ReleaseSearchSchema,
} from "@ValenceContracts/schemas/Indexer";

describe("IndexerDraftSchema", () => {
  it("fills in what somebody adding an indexer need not decide", () => {
    expect(
      IndexerDraftSchema.parse({
        name: " UsenetSite ",
        kind: "newznab",
        url: "https://api.usenet.example",
      }),
    ).toEqual({
      name: "UsenetSite",
      kind: "newznab",
      url: "https://api.usenet.example",
      apiKey: "",
      priority: 25,
      isEnabled: true,
      categories: [],
      requestsPerMinute: null,
      removesWhenDone: null,
      seedSeconds: null,
      seedRatio: null,
      libraryIds: [],
      timeoutSeconds: 30,
      definitionId: null,
      settings: {},
    });
  });

  it("refuses a priority outside the range", () => {
    expect(() =>
      IndexerDraftSchema.parse({
        name: "Too eager",
        kind: "torznab",
        url: "http://jackett:9117",
        priority: 0,
      }),
    ).toThrow();
  });
});

describe("IndexerChangeSchema", () => {
  it("takes any part of an indexer on its own", () => {
    expect(IndexerChangeSchema.parse({ isEnabled: false })).toEqual({ isEnabled: false });
  });
});

describe("IndexerSchema", () => {
  it("never carries the key itself, only whether there is one", () => {
    expect(Object.keys(IndexerSchema.shape)).not.toContain("apiKey");
    expect(Object.keys(IndexerSchema.shape)).toContain("hasApiKey");
  });
});

describe("ReleaseSearchSchema", () => {
  it("searches everything for nothing in particular by default", () => {
    expect(ReleaseSearchSchema.parse({})).toEqual({ query: "", mode: "search" });
  });

  it("refuses an IMDb id that is not one", () => {
    expect(() => ReleaseSearchSchema.parse({ mode: "movie", imdbId: "1375666" })).toThrow();
  });
});
