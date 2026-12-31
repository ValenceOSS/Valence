import { describe, expect, it } from "vitest";
import { refuseWith } from "@ValenceI18n/refuseWith";
import { verbatimMessage } from "@ValenceI18n/verbatimMessage";

describe("refuseWith", () => {
  it("answers with a message already held", () => {
    expect(refuseWith(verbatimMessage("disk full"))).toEqual({
      error: "disk full",
      code: null,
      values: {},
    });
  });
});
