import { describe, expect, it } from "vitest";
import {
  RequestsAvailabilitySchema,
  RequestsMemorySchema,
  RequestsStatusSchema,
} from "@ValenceContracts/schemas/Requests";

describe("Requests", () => {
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

  it("reads no processor figure from a requests service too old to give one", () => {
    expect(RequestsMemorySchema.parse({ bytes: 3_200_000_000 })).toEqual({
      bytes: 3_200_000_000,
      cpuPercent: null,
    });
  });

  it("takes every kind but a song from a server that names none, as older servers do not", () => {
    expect(RequestsAvailabilitySchema.parse({ isEnabled: false })).toEqual({
      isEnabled: false,
      kinds: ["film", "series", "artist", "album", "book", "bookSeries"],
    });
  });
});
