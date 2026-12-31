import { describe, expect, it } from "vitest";
import { storageText } from "@ValenceLabsSite/lab/storageText";

describe("storageText", () => {
  it("says gigabytes below a thousand and terabytes from there", () => {
    expect(storageText(512.4)).toBe("512 GB");
    expect(storageText(2400)).toBe("2.4 TB");
  });
});
