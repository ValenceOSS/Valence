import { describe, expect, it } from "vitest";
import "@ValenceUI/stubCanvas";

describe("stubCanvas", () => {
  it("says there is nothing to draw on, as a browser does for a context it cannot give", () => {
    const canvas = document.createElement("canvas");

    expect(canvas.getContext("2d")).toBeNull();
    expect(canvas.getContext("webgl")).toBeNull();
    expect(canvas.getContext("webgl2")).toBeNull();
  });
});
