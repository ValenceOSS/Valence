import { describe, expect, it } from "vitest";
import { pauseAskedFor } from "@ValenceRequests/indexers/pauseAskedFor";

const NOW = Date.parse("2026-12-24T12:00:00.000Z");

describe("pauseAskedFor", () => {
  it("waits as long as the site asks, in seconds or until a date", () => {
    expect(pauseAskedFor("90", NOW)).toEqual({ ms: 90_000, isExact: true });
    expect(pauseAskedFor("Thu, 24 Dec 2026 12:10:00 GMT", NOW)).toEqual({
      ms: 10 * 60_000,
      isExact: true,
    });
  });

  it("never waits more than a day", () => {
    expect(pauseAskedFor("9999999", NOW)).toEqual({ ms: 24 * 60 * 60_000, isExact: true });
  });

  it.each([null, "", "soon", "0", "Thu, 24 Dec 2026 11:00:00 GMT"])(
    "waits at least an hour when the site says %s",
    (retryAfter) => {
      expect(pauseAskedFor(retryAfter, NOW)).toEqual({ ms: 60 * 60_000, isExact: false });
    },
  );
});
