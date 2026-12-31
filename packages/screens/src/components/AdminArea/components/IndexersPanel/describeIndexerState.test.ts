import { verbatimMessage } from "@ValenceI18n/verbatimMessage";
import { describe, expect, it } from "vitest";
import { describeIndexerState } from "@ValenceScreens/components/AdminArea/components/IndexersPanel/describeIndexerState";
import type { Indexer } from "@ValenceContracts/schemas/Indexer";

const AN_INDEXER: Indexer = {
  id: "0f8fad5b-d9cb-469f-a165-70867728950e",
  name: "Jackett",
  kind: "torznab",
  url: "http://jackett:9117/",
  hasApiKey: true,
  definitionId: null,
  settings: {},
  secretsSet: [],
  privacy: null,
  priority: 25,
  isEnabled: true,
  categories: [],
  requestsPerMinute: null,
  timeoutSeconds: 30,
  capabilities: {
    categories: [],
    modes: [
      { mode: "search", parameters: ["q"] },
      { mode: "movie", parameters: ["q"] },
      { mode: "tv", parameters: ["q"] },
    ],
    limit: null,
  },
  failures: 0,
  lastProblem: null,
  lastProblemCode: null,
  lastFailedAt: null,
  turnedOffBecause: null,
  sourceAppId: null,
  sourceIndexerId: null,
  libraryIds: [],
  removesWhenDone: null,
  seedSeconds: null,
  seedRatio: null,
  createdAt: "2026-09-19T00:00:00.000Z",
  updatedAt: "2026-09-19T00:00:00.000Z",
};

describe("describeIndexerState", () => {
  it("says an indexer that answers is working", () => {
    expect(describeIndexerState(AN_INDEXER)).toEqual({
      label: "Online",
      tone: "success",
      detail: null,
    });
  });

  it("says one nobody has tried has not been", () => {
    expect(describeIndexerState({ ...AN_INDEXER, capabilities: null }).label).toBe("Not tested");
  });

  it("says how often one has failed, and why", () => {
    expect(
      describeIndexerState({
        ...AN_INDEXER,
        failures: 1,
        lastProblem: verbatimMessage("Timed out"),
      }),
    ).toEqual({
      label: "Failed once",
      tone: "warning",
      detail: "Timed out",
      help: null,
    });
    expect(
      describeIndexerState({
        ...AN_INDEXER,
        failures: 1,
        lastProblem: verbatimMessage("Refused"),
        lastProblemCode: "CloudflareRefusesAddress",
      }).help,
    ).toBe(
      "https://docs.getvalence.app/install/requesting#a-sites-cloudflare-refuses-your-address",
    );
    expect(describeIndexerState({ ...AN_INDEXER, failures: 3 }).label).toBe("Failed 3 times");
  });

  it("says until when searches skip one that is being left alone", () => {
    const paused = {
      ...AN_INDEXER,
      failures: 1,
      lastProblem: verbatimMessage("Timed out"),
      restsUntil: "2026-12-24T12:01:00.000Z",
    };

    expect(describeIndexerState(paused, Date.parse("2026-12-24T12:00:30.000Z")).detail).toMatch(
      /Timed out\. Searches skip it until .+\.$/u,
    );
    expect(describeIndexerState(paused, Date.parse("2026-12-24T12:01:00.000Z")).detail).toBe(
      "Timed out",
    );
  });

  it("says until when searches skip one resting after several failures", () => {
    const described = describeIndexerState(
      {
        ...AN_INDEXER,
        failures: 5,
        turnedOffBecause: verbatimMessage("Resting after 5 failures in a row: Timed out."),
        restsUntil: "2026-12-24T12:05:00.000Z",
      },
      Date.parse("2026-12-24T12:00:00.000Z"),
    );

    expect(described.label).toBe("Resting");
    expect(described.detail).toMatch(
      /Resting after 5 failures in a row: Timed out\. Searches skip it until .+\.$/u,
    );
  });

  it("says one somebody switched off is off", () => {
    expect(describeIndexerState({ ...AN_INDEXER, isEnabled: false }).label).toBe("Off");
  });

  it("says why Valence turned one off", () => {
    expect(
      describeIndexerState({
        ...AN_INDEXER,
        isEnabled: false,
        turnedOffBecause: verbatimMessage("Turned off after 5 failures in a row"),
        removesWhenDone: null,
        seedSeconds: null,
        seedRatio: null,
      }),
    ).toEqual({
      label: "Resting",
      tone: "danger",
      detail: "Turned off after 5 failures in a row",
      help: null,
    });
  });
});
