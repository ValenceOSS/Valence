import { glowOf } from "@ValenceNative/pictures/glowOf";

describe("glowOf", () => {
  it("draws nothing from a colour it cannot read", () => {
    expect(glowOf("not a colour", true)).not.toContain("rgba");
  });
});
