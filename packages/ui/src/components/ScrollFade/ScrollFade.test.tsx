import { render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { ScrollFade } from "@ValenceUI/ScrollFade";

describe("ScrollFade", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("can be focused to scroll from the keyboard while there is more to scroll to", () => {
    vi.spyOn(HTMLElement.prototype, "scrollHeight", "get").mockReturnValue(400);
    vi.spyOn(HTMLElement.prototype, "clientHeight", "get").mockReturnValue(100);

    render(
      <ScrollFade className="max-h-24">
        <p>Long</p>
      </ScrollFade>,
    );

    const box = screen.getByText("Long").parentElement;

    expect(box).toHaveAttribute("data-more-below");
    expect(box).toHaveAttribute("tabindex", "0");
  });

  it("cannot be focused while everything fits", () => {
    render(
      <ScrollFade>
        <p>Short</p>
      </ScrollFade>,
    );

    expect(screen.getByText("Short").parentElement).not.toHaveAttribute("tabindex");
  });
});
