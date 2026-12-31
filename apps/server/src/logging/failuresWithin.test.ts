import { describe, expect, it } from "vitest";
import { failuresWithin } from "@ValenceServer/logging/failuresWithin";

describe("failuresWithin", () => {
  it("lists a failure with nothing beneath it alone", () => {
    const failure = new Error("No video stream.");

    expect(failuresWithin(failure)).toEqual([failure]);
  });

  it("follows each cause, outermost first", () => {
    const refused = new Error("connect ECONNREFUSED");
    const fetching = new Error("fetch failed", { cause: refused });

    expect(failuresWithin(fetching)).toEqual([fetching, refused]);
  });

  it("follows the first attempt gathered in an AggregateError", () => {
    const attempt = new Error("connect ETIMEDOUT");
    const gathered = new AggregateError([attempt]);

    expect(failuresWithin(new Error("fetch failed", { cause: gathered }))).toContain(attempt);
  });

  it("stops a few deep, however long the chain", () => {
    const deepest = new Error("0");
    const chain = [1, 2, 3, 4, 5].reduce(
      (cause, depth) => new Error(String(depth), { cause }),
      deepest,
    );

    expect(failuresWithin(chain).map((failure) => failure.message)).toEqual(["5", "4", "3", "2"]);
  });
});
