import { describe, expect, it } from "vitest";
import { codeOf } from "@ValenceServer/logging/codeOf";

describe("codeOf", () => {
  it("reads the code a failure carries", () => {
    expect(codeOf(Object.assign(new Error("refused"), { code: "ECONNREFUSED" }))).toBe(
      "ECONNREFUSED",
    );
  });

  it("says nothing for a failure without one, or with a number for one", () => {
    expect(codeOf(new Error("plain"))).toBeNull();
    expect(codeOf(Object.assign(new Error("numbered"), { code: 7 }))).toBeNull();
  });
});
