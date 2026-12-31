import { describe, expect, it } from "vitest";
import { profileColourOf } from "@ValenceCore/functions/profileColourOf";

describe("profileColourOf", () => {
  it("keeps a colour already between dark and pale as it is", () => {
    expect(profileColourOf([0, 0, 153])).toBe("#000099");
  });

  it("keeps the hue and how much colour there is, from red, green or blue", () => {
    expect(profileColourOf([204, 102, 0])).toBe("#cc6600");
    expect(profileColourOf([0, 204, 102])).toBe("#00cc66");
    expect(profileColourOf([102, 0, 204])).toBe("#6600cc");
  });

  it("lifts a dark photograph’s colour out of the gloom", () => {
    expect(profileColourOf([20, 10, 10])).toBe("#733939");
  });

  it("holds a pale photograph’s colour back from the glare", () => {
    expect(profileColourOf([255, 255, 255])).toBe("#e6e6e6");
  });

  it("gives black a grey that still shows", () => {
    expect(profileColourOf([0, 0, 0])).toBe("#737373");
  });
});
