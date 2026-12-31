import { describe, expect, it } from "vitest";
import { partsOfCredit } from "@ValenceCore/functions/partsOfCredit";

describe("partsOfCredit", () => {
  it("splits a credit at each way of joining two artists", () => {
    expect(partsOfCredit("One & Another")).toEqual(["One", "Another"]);
    expect(partsOfCredit("One x Another, Third + Fourth")).toEqual([
      "One",
      "Another",
      "Third",
      "Fourth",
    ]);
    expect(partsOfCredit("One feat. Another")).toEqual(["One", "Another"]);
  });

  it("keeps a credit naming one artist whole", () => {
    expect(partsOfCredit("Sleep Token")).toEqual(["Sleep Token"]);
    expect(partsOfCredit("Xavier")).toEqual(["Xavier"]);
  });
});
