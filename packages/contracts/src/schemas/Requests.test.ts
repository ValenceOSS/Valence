import { verbatimMessage } from "@ValenceI18n/verbatimMessage";
import { describe, expect, it } from "vitest";
import {
  NO_WORK,
  RequestsAvailabilitySchema,
  RequestsOverviewSchema,
  RequestsMemorySchema,
  RequestsStatusSchema,
} from "./Requests";

const A_STATUS = {
  version: "0.4.0",
  vpn: {
    isConfigured: true,
    isUp: true,
    publicAddress: "203.0.113.7",
    country: "Netherlands",
    checkedAt: "2026-09-19T00:00:00.000Z",
    problem: null,
    problemCode: null,
  },
  indexers: {
    total: 2,
    enabled: 2,
    failing: [
      {
        id: "0f8fad5b-d9cb-469f-a165-70867728950e",
        name: "Jackett",
        problem: verbatimMessage("The site’s Cloudflare refuses this address outright"),
        problemCode: "CloudflareRefusesAddress",
      },
    ],
  },
  solver: {
    isRunning: true,
    sites: 2,
    runningSince: "2026-09-19T00:00:00.000Z",
    passed: 14,
    failed: 1,
    lastPassedAt: "2026-09-19T00:05:00.000Z",
    lastFailedAt: "2026-09-19T00:01:00.000Z",
    problem: verbatimMessage("Timed out after 60 seconds getting past the site’s browser check"),
    startProblem: null,
  },
  fetchesSongs: true,
};

describe("Requests", () => {
  it("reads what the requests service says about itself", () => {
    expect(RequestsStatusSchema.parse(A_STATUS)).toEqual(A_STATUS);
  });

  it("reads a service with no VPN set up, and one too old to say about its indexers, solver or songs", () => {
    const status = {
      version: "0.4.0",
      vpn: {
        isConfigured: false,
        isUp: null,
        publicAddress: null,
        country: null,
        checkedAt: null,
        problem: null,
      },
    };

    expect(RequestsStatusSchema.parse(status)).toEqual({
      ...status,
      vpn: { ...status.vpn, problemCode: null },
      indexers: { total: 0, enabled: 0, failing: [] },
      solver: null,
    });
  });

  it("reads what the requests service costs in memory and processor, and nothing below zero", () => {
    expect(RequestsMemorySchema.parse({ bytes: 3_200_000_000, cpuPercent: 42.5 })).toEqual({
      bytes: 3_200_000_000,
      cpuPercent: 42.5,
    });
    expect(RequestsMemorySchema.safeParse({ bytes: -1 }).success).toBe(false);
    expect(RequestsMemorySchema.safeParse({ bytes: 1, cpuPercent: -1 }).success).toBe(false);
  });

  it("reads no processor figure from a requests service too old to give one", () => {
    expect(RequestsMemorySchema.parse({ bytes: 3_200_000_000 })).toEqual({
      bytes: 3_200_000_000,
      cpuPercent: null,
    });
  });

  it("reads whether requesting is on at all", () => {
    expect(
      RequestsAvailabilitySchema.parse({ isEnabled: true, kinds: ["film"], songs: true }),
    ).toEqual({
      isEnabled: true,
      kinds: ["film"],
      songs: true,
    });
  });

  it("takes every kind but a song from a server that names none, as older servers do not", () => {
    expect(RequestsAvailabilitySchema.parse({ isEnabled: false })).toEqual({
      isEnabled: false,
      kinds: ["film", "series", "artist", "album", "book", "bookSeries"],
    });
  });

  it("reads the overview of a service that could not be reached, which has no work to show", () => {
    const overview = {
      address: "http://requests:8421",
      isReachable: false,
      checkedAt: null,
      status: null,
    };

    expect(RequestsOverviewSchema.parse(overview)).toEqual({
      ...overview,
      problem: null,
      problemCode: null,
      work: NO_WORK,
    });
  });

  it("reads why the service could not be reached, and what kind of problem that is", () => {
    expect(
      RequestsOverviewSchema.parse({
        address: "http://requests:8421",
        isReachable: false,
        problem: verbatimMessage("http://requests:8421 refused the secret"),
        problemCode: "RequestsSecretRefused",
        checkedAt: null,
        status: null,
      }),
    ).toMatchObject({
      problem: verbatimMessage("http://requests:8421 refused the secret"),
      problemCode: "RequestsSecretRefused",
    });
  });

  it("reads what the service is working on", () => {
    const work = {
      awaitingApproval: 2,
      searching: 1,
      downloading: 3,
      failed: 0,
      arrivedToday: 4,
      downloadBytesPerSecond: 12_582_912,
      clients: {
        total: 2,
        reachable: 1,
        failing: [{ name: "qBittorrent", problem: verbatimMessage("No answer") }],
      },
    };

    expect(
      RequestsOverviewSchema.parse({
        address: "http://requests:8421",
        isReachable: true,
        checkedAt: null,
        status: null,
        work,
      }).work,
    ).toEqual(work);
  });
});
