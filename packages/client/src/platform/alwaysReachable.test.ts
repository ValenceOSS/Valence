import { describe, expect, it } from "vitest";
import { alwaysReachable } from "@ValenceClient/platform/alwaysReachable";

describe("alwaysReachable", () => {
  it("says the server is there, which is the safe way to be wrong", () => {
    expect(alwaysReachable().isReachable()).toBe(true);
  });
});
