import { describe, expect, it } from "vitest";
import { makePseudonymSecret } from "@ValenceServer/linking/makePseudonymSecret";

describe("makePseudonymSecret", () => {
  it("makes a long secret, different every time", () => {
    const one = makePseudonymSecret();

    expect(one).toHaveLength(43);
    expect(makePseudonymSecret()).not.toBe(one);
  });
});
