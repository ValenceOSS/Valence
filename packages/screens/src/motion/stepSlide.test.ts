import { describe, expect, it } from "vitest";
import { stepSlide } from "@ValenceScreens/motion/stepSlide";

describe("stepSlide", () => {
  it("only fades where motion is reduced", () => {
    expect(stepSlide(true)).toEqual({
      enter: { opacity: 0 },
      center: { opacity: 1 },
      exit: { opacity: 0 },
    });
  });

  it("comes in from the side it is heading and leaves by the other, down the page when asked", () => {
    const steps = stepSlide(false, "y");
    const enter = steps["enter"];
    const exit = steps["exit"];

    expect(typeof enter === "function" ? enter(1, {}, {}) : null).toMatchObject({ y: 56 });
    expect(typeof exit === "function" ? exit(1, {}, {}) : null).toMatchObject({ y: -56 });
    expect(steps["center"]).toMatchObject({ opacity: 1, y: 0 });
  });
});
