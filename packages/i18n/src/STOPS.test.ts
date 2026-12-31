import { describe, expect, it } from "vitest";
import { STOP_MARK } from "@ValenceI18n/STOP_MARK";
import { STOPS } from "@ValenceI18n/STOPS";

describe("STOPS", () => {
  it("drops the full stop after marked words, and the mark wherever it is", () => {
    expect(STOPS.process(`Failed: gone?${STOP_MARK}. Again.`, "k", {}, null)).toBe(
      "Failed: gone? Again.",
    );
    expect(STOPS.process(`Was it ${STOP_MARK}here`, "k", {}, null)).toBe("Was it here");
  });
});
