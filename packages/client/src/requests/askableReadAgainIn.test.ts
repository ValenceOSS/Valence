import { describe, expect, it } from "vitest";
import { aCatalogueTitleDetail } from "@ValenceClient/testing/aCatalogueTitleDetail";
import { askableReadAgainIn } from "@ValenceClient/requests/askableReadAgainIn";

describe("askableReadAgainIn", () => {
  it("asks again as often as asked while a request for it is moving", () => {
    const requested = aCatalogueTitleDetail({
      standing: { status: "requested", mediaId: null, requestId: null, requestState: null },
    });

    expect(askableReadAgainIn(requested, 50, 4000)).toBe(4000);
  });

  it("asks again soon while the server is still reading part of it, for a while at most", () => {
    const reading = aCatalogueTitleDetail({ isStillReading: true });

    expect(askableReadAgainIn(reading, 1, 4000)).toBe(1500);
    expect(askableReadAgainIn(reading, 20, 4000)).toBe(false);
  });

  it("does not ask again about a title read in full, or one not read yet", () => {
    expect(askableReadAgainIn(aCatalogueTitleDetail(), 1, 4000)).toBe(false);
    expect(askableReadAgainIn(undefined, 0, 4000)).toBe(false);
  });
});
