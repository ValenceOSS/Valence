import { describe, expect, it } from "vitest";
import { HeldFileSchema, WhatToKeepSchema } from "@ValenceContracts/schemas/HeldFile";

const asked = {
  downloadId: "2b2b7f7e-2f0e-4a5e-9c2f-2b9b1e1f0a11",
  mediaId: "9c858901-8a57-4791-81fe-4c455b099bc9",
  title: "The Third Man",
  quality: "original",
};

const onDisk = {
  ...asked,
  seriesId: null,
  seriesTitle: null,
  durationSeconds: 5940,
  ofBytes: 4_200_000_000,
  state: "here",
  bytes: 4_200_000_000,
  bytesPerSecond: null,
  failure: null,
  keptAt: "2026-08-22T00:00:00.000Z",
  hasPoster: true,
  hasStill: false,
  hasTrickplay: false,
};

describe("WhatToKeepSchema", () => {
  it("treats a film as a programme with nothing around it", () => {
    expect(WhatToKeepSchema.parse(asked).seriesId).toBeNull();
  });

  it("allows a size nobody knows yet, because the server may still be preparing it", () => {
    expect(WhatToKeepSchema.parse(asked).ofBytes).toBeNull();
  });
});

describe("HeldFileSchema", () => {
  it("assumes no artwork rather than a broken image", () => {
    const { hasPoster, ...without } = onDisk;

    expect([hasPoster, HeldFileSchema.parse(without).hasPoster]).toEqual([true, false]);
  });
});
