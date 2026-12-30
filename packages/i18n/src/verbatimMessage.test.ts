import { describe, expect, it } from "vitest";
import { verbatimMessage } from "./verbatimMessage";

describe("verbatimMessage", () => {
  it("holds text from elsewhere with no key", () => {
    expect(verbatimMessage("disk full")).toEqual({ code: null, message: "disk full", values: {} });
  });
});
