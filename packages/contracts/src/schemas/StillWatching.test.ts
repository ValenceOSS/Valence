import { describe, expect, it } from "vitest";
import {
  STILL_WATCHING_DEFAULT,
  STILL_WATCHING_MAX,
  STILL_WATCHING_OFF,
  StillWatchingSchema,
  neverAsks,
  shouldAskStillWatching,
} from "@ValenceContracts/schemas/StillWatching";

describe("shouldAskStillWatching", () => {
  it("says nothing before the allowance is used up", () => {
    expect(shouldAskStillWatching(3, 4)).toBe(false);
  });

  it("asks once enough episodes have carried on by themselves", () => {
    expect(shouldAskStillWatching(4, 4)).toBe(true);
  });

  it("keeps asking rather than giving up after the first time", () => {
    expect(shouldAskStillWatching(9, 4)).toBe(true);
  });

  it("never asks a profile that turned it off", () => {
    expect(shouldAskStillWatching(100, STILL_WATCHING_OFF)).toBe(false);
  });
});

describe("neverAsks", () => {
  it("is true only where the question is turned off", () => {
    expect(neverAsks(STILL_WATCHING_OFF)).toBe(true);
    expect(neverAsks(1)).toBe(false);
    expect(neverAsks(STILL_WATCHING_DEFAULT)).toBe(false);
  });
});

describe("StillWatchingSchema", () => {
  it("takes the default when a profile has said nothing", () => {
    expect(StillWatchingSchema.parse(undefined)).toBe(STILL_WATCHING_DEFAULT);
  });

  it("refuses an allowance so high it would never fire", () => {
    expect(StillWatchingSchema.safeParse(STILL_WATCHING_MAX + 1).success).toBe(false);
  });
});
