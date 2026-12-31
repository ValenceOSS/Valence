import { describe, expect, it } from "vitest";
import { glowOfLights } from "@ValenceCore/functions/glowOfLights";

describe("glowOfLights", () => {
  it("glows nothing where there are no lights", () => {
    expect(glowOfLights([])).toBeNull();
  });

  it("glows nothing where the picture is too nearly grey", () => {
    expect(glowOfLights([{ colour: "#808080" }, { colour: "#838280" }])).toBeNull();
  });

  it("leaves out lights it cannot read", () => {
    expect(glowOfLights([{ colour: "nonsense" }])).toBeNull();
  });

  it("takes the most vivid of the lights", () => {
    expect(glowOfLights([{ colour: "#808080" }, { colour: "#ff0000" }])).toBe("#ff0000");
  });

  it("weighs how much of the picture each light covers", () => {
    expect(
      glowOfLights([
        { colour: "#ff0000", weight: 0.1 },
        { colour: "#00ff00", weight: 1 },
      ]),
    ).toBe("#00ff00");
  });

  it("lifts a dark colour until it is bright enough to light a page", () => {
    expect(glowOfLights([{ colour: "#400000" }])).toBe("#c70000");
  });
});
