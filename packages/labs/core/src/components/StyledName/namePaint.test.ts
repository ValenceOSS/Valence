import { describe, expect, it } from "vitest";
import { namePaint } from "@ValenceLabs/core/components/StyledName/namePaint";

describe("namePaint", () => {
  it("leaves a name plain when nothing was chosen", () => {
    expect(namePaint({})).toEqual({});
  });

  it("paints one colour, or a gradient through its letters", () => {
    expect(namePaint({ colour: "#ff0000" })).toEqual({ color: "#ff0000" });
    expect(namePaint({ colour: "#ff0000", to: "#00ff00" })).toMatchObject({
      backgroundImage: "linear-gradient(90deg, #ff0000, #00ff00)",
      color: "transparent",
    });
  });

  it("sets the typeface and its weight", () => {
    expect(namePaint({ family: "Manrope", weight: 800 })).toEqual({
      fontFamily: "Manrope",
      fontWeight: 800,
    });
  });

  it("glows in its own colour, and outlines with a stroke", () => {
    expect(namePaint({ colour: "#ff0000", effect: "glow" }).filter).toContain("#ff0000");
    expect(namePaint({ effect: "outline" })).toHaveProperty("WebkitTextStroke");
  });
});
