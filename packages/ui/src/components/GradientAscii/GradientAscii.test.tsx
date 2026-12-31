import { render } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { GradientAscii } from "@ValenceUI/GradientAscii";

afterEach(() => {
  vi.restoreAllMocks();
  delete document.documentElement.dataset.graphics;
});

describe("GradientAscii", () => {
  it("comes and goes quietly where the browser has no WebGL 2", () => {
    const { unmount } = render(<GradientAscii />);

    expect(unmount).not.toThrow();
  });

  it("draws nothing where the page is drawn without a graphics card", () => {
    document.documentElement.dataset.graphics = "software";

    const getContext = vi.spyOn(HTMLCanvasElement.prototype, "getContext");

    render(<GradientAscii />);

    expect(getContext).not.toHaveBeenCalled();
  });
});
