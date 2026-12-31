import { describe, expect, it } from "vitest";
import { isOnItsFirstTry } from "@ValenceClient/query/isOnItsFirstTry";

describe("isOnItsFirstTry", () => {
  it("is worth waiting for while its first try is under way", () => {
    expect(isOnItsFirstTry({ isLoading: true, failureCount: 0 })).toBe(true);
  });

  it("is not once a try has failed, however long it goes on trying", () => {
    expect(isOnItsFirstTry({ isLoading: true, failureCount: 1 })).toBe(false);
  });

  it("is not once it has an answer, or where it is not asking", () => {
    expect(isOnItsFirstTry({ isLoading: false, failureCount: 0 })).toBe(false);
  });
});
