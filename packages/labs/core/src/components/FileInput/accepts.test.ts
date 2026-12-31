import { describe, expect, it } from "vitest";
import { accepts } from "@ValenceLabs/core/components/FileInput/accepts";

const poster = new File(["x"], "Poster.JPG", { type: "image/jpeg" });

describe("accepts", () => {
  it("takes anything without a list", () => {
    expect(accepts(poster, undefined)).toBe(true);
    expect(accepts(poster, " ")).toBe(true);
  });

  it("matches by ending, family or exact type", () => {
    expect(accepts(poster, ".srt, .jpg")).toBe(true);
    expect(accepts(poster, "image/*")).toBe(true);
    expect(accepts(poster, "image/jpeg")).toBe(true);
  });

  it("refuses a file the list does not name", () => {
    expect(accepts(poster, "video/*,.srt")).toBe(false);
  });
});
