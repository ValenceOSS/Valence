import { describe, expect, it } from "vitest";
import { TITLE_STATUS_TONES } from "@ValenceScreens/requests/TITLE_STATUS_TONES";

describe("TITLE_STATUS_TONES", () => {
  it("gives a status whose tone carries no mark one of its own", () => {
    expect(TITLE_STATUS_TONES.toApprove.icon).toBeDefined();
    expect(TITLE_STATUS_TONES.notFollowed.icon).toBeDefined();
  });
});
