import { describe, expect, it } from "vitest";
import { isAPin } from "@ValenceContracts/functions/isAPin";

describe("isAPin", () => {
  it("takes four digits", () => {
    expect(isAPin("1234")).toBe(true);
    expect(isAPin("0000")).toBe(true);
  });

  it("refuses too few, too many, or anything but digits", () => {
    expect(isAPin("123")).toBe(false);
    expect(isAPin("12345")).toBe(false);
    expect(isAPin("12a4")).toBe(false);
    expect(isAPin(" 1234")).toBe(false);
  });
});
