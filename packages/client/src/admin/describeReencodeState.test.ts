import { describe, expect, it } from "vitest";
import { REENCODE_STATES } from "@ValenceContracts/schemas/Reencode";
import { describeReencodeState } from "@ValenceClient/admin/describeReencodeState";

describe("describeReencodeState", () => {
  it("never answers with the state name it was given", () => {
    for (const state of REENCODE_STATES) {
      expect(describeReencodeState(state)).not.toBe(state);
    }
  });
});
