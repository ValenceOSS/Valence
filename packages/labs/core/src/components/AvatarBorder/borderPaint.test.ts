import { describe, expect, it } from "vitest";
import { borderPaint } from "@ValenceLabs/core/components/AvatarBorder/borderPaint";

describe("borderPaint", () => {
  it("paints nothing without a border", () => {
    expect(borderPaint(null, "#ffffff", "#000000")).toEqual({});
  });

  it("paints a ring in its colour, and a gradient through both", () => {
    expect(borderPaint("ring", "#ff0000", "#00ff00").background).toBe("#ff0000");
    expect(String(borderPaint("gradient", "#ff0000", "#00ff00").background)).toContain("#00ff00");
  });

  it("keeps a dashed line apart from the picture", () => {
    expect(borderPaint("dashed", "#ff0000", "#00ff00")).toMatchObject({
      outline: "var(--bw) dashed #ff0000",
    });
  });

  it("draws two rings, one in each colour", () => {
    const paint = borderPaint("double", "#ff0000", "#00ff00");

    expect(String(paint.boxShadow)).toContain("#ff0000");
    expect(String(paint.outline)).toContain("#00ff00");
  });

  it("lights a glow in both colours", () => {
    const glow = String(borderPaint("glow", "#ff0000", "#00ff00").boxShadow);

    expect(glow).toContain("#ff0000");
    expect(glow).toContain("#00ff00");
  });
});
