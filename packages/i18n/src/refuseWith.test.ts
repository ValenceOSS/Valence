import { describe, expect, it } from "vitest";
import { refuseWith } from "./refuseWith";
import { verbatimMessage } from "./verbatimMessage";

describe("refuseWith", () => {
  it("answers with a message already held", () => {
    expect(refuseWith(verbatimMessage("disk full"))).toEqual({
      error: "disk full",
      code: null,
      values: {},
    });
  });
});
