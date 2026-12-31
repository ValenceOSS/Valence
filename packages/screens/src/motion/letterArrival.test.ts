import { describe, expect, it } from "vitest";
import { letterArrival } from "@ValenceScreens/motion/letterArrival";

describe("letterArrival", () => {
  it("rises from just below after its delay", () => {
    expect(letterArrival(0.2, false)).toMatchObject({
      initial: { opacity: 0, y: 8 },
      animate: { opacity: 1, y: 0 },
      transition: { delay: 0.2 },
    });
  });

  it("is simply there for whoever asked for stillness", () => {
    expect(letterArrival(0.2, true)).toEqual({ initial: false, animate: { opacity: 1, y: 0 } });
  });
});
