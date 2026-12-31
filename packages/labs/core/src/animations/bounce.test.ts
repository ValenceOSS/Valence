import { afterEach, describe, expect, it } from "vitest";
import { bounce } from "@ValenceLabs/core/animations/bounce";

afterEach(() => {
  document.documentElement.removeAttribute("style");
});

describe("bounce", () => {
  it("reads the house curve and mirrors it for closing", () => {
    document.documentElement.style.setProperty("--bounce-ease", "cubic-bezier(0.2, 1.4, 0.6, 1)");
    document.documentElement.style.setProperty("--bounce-dur", "0.5s");
    expect(bounce()).toEqual({
      ease: "cubic-bezier(0.2, 1.4, 0.6, 1)",
      mirrored: "cubic-bezier(0.4, 0, 0.8, -0.4)",
      dur: 500,
    });
  });

  it("falls back to its own curve and length", () => {
    const { mirrored, dur } = bounce();
    expect(mirrored).toBe("cubic-bezier(0.36, 0, 0.66, -0.56)");
    expect(dur).toBe(450);
  });
});
