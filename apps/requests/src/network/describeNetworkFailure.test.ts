import { describe, expect, it } from "vitest";
import { describeNetworkFailure } from "@ValenceRequests/network/describeNetworkFailure";

describe("describeNetworkFailure", () => {
  it("says what was thrown, by its name and words", () => {
    expect(describeNetworkFailure(new TypeError("That is not an address"))).toBe(
      "TypeError: That is not an address",
    );
  });

  it('brings out the cause Node keeps behind a bare "fetch failed"', () => {
    const refused = Object.assign(new Error("connect ECONNREFUSED 127.0.0.1:8085"), {
      code: "ECONNREFUSED",
    });

    expect(describeNetworkFailure(new TypeError("fetch failed", { cause: refused }))).toBe(
      "TypeError: fetch failed (connect ECONNREFUSED 127.0.0.1:8085)",
    );
  });

  it("falls back to the cause’s code where it says nothing else", () => {
    const many = Object.assign(new AggregateError([], ""), { code: "ECONNREFUSED" });

    expect(describeNetworkFailure(new TypeError("fetch failed", { cause: many }))).toBe(
      "TypeError: fetch failed (ECONNREFUSED)",
    );
  });

  it("leaves out a cause that adds nothing", () => {
    expect(describeNetworkFailure(new Error("gone", { cause: "a string" }))).toBe("Error: gone");
    expect(describeNetworkFailure(new Error("gone", { cause: new Error("gone") }))).toBe(
      "Error: gone",
    );
  });
});
