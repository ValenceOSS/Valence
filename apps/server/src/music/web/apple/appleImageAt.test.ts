import { describe, expect, it } from "vitest";
import { appleImageAt } from "@ValenceServer/music/web/apple/appleImageAt";

describe("appleImageAt", () => {
  it("fills in the size and format", () => {
    expect(appleImageAt("https://is1.mzstatic.com/a.png/{w}x{h}SC.DN02.{f}?l=en-GB", 600)).toBe(
      "https://is1.mzstatic.com/a.png/600x600SC.DN02.jpg?l=en-GB",
    );
  });
});
