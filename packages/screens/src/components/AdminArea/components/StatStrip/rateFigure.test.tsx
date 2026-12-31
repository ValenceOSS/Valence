import { render } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { rateFigure } from "@ValenceScreens/components/AdminArea/components/StatStrip/rateFigure";

describe("rateFigure", () => {
  it("tells what is coming in with its unit apart", () => {
    const figure = rateFigure(2048, null);

    expect(render(<>{figure.value}</>).container).toHaveTextContent("↓ 2");
    expect(figure.unit).toBe("KB/s");
  });

  it("writes what is going out beneath", () => {
    const figure = rateFigure(2048, 1024);

    expect(render(<>{figure.detail}</>).container).toHaveTextContent("↑ 1");
  });

  it("says nothing of what is going out where it is not known", () => {
    expect(rateFigure(2048, null).detail).toBeUndefined();
  });
});
