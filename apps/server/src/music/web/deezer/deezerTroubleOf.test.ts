import { describe, expect, it } from "vitest";
import { deezerTroubleOf } from "@ValenceServer/music/web/deezer/deezerTroubleOf";

describe("deezerTroubleOf", () => {
  it("says Deezer is over its quota, or busy, where it answers so", () => {
    expect(deezerTroubleOf({ error: { type: "Exception", message: "Quota", code: 4 } })).toBe(
      "rateLimited",
    );
    expect(deezerTroubleOf({ error: { type: "Exception", message: "Busy", code: 700 } })).toBe(
      "faulty",
    );
  });

  it("takes no such thing, and any answer that is not an error, as an answer", () => {
    expect(
      deezerTroubleOf({ error: { type: "DataException", message: "no data", code: 800 } }),
    ).toBeNull();
    expect(deezerTroubleOf({ data: [] })).toBeNull();
    expect(deezerTroubleOf(null)).toBeNull();
  });
});
