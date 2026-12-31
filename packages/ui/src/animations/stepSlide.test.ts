import { describe, expect, it } from "vitest";
import { stepSlide } from "@ValenceUI/animations/stepSlide";

describe("stepSlide", () => {
  it("arrives from the side it was reached from and leaves by the other", () => {
    const variants = stepSlide(false);
    const enter = variants.enter;
    const exit = variants.exit;

    expect(typeof enter === "function" ? enter(1, {}, {}) : enter).toMatchObject({ x: 56 });
    expect(typeof enter === "function" ? enter(-1, {}, {}) : enter).toMatchObject({ x: -56 });
    expect(typeof exit === "function" ? exit(1, {}, {}) : exit).toMatchObject({ x: -56 });
  });

  it("slides up and down for steps chosen from a list", () => {
    const variants = stepSlide(false, "y");
    const enter = variants.enter;
    const exit = variants.exit;

    expect(typeof enter === "function" ? enter(1, {}, {}) : enter).toMatchObject({ y: 56 });
    expect(typeof enter === "function" ? enter(-1, {}, {}) : enter).toMatchObject({ y: -56 });
    expect(typeof exit === "function" ? exit(1, {}, {}) : exit).toMatchObject({ y: -56 });
    expect(variants.center).toMatchObject({ y: 0 });
  });
});
