import { act, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { StackingMark } from "@ValenceLabs/core/components/StackingMark/StackingMark";

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("StackingMark", () => {
  it("is a picture with a name where it is given one", () => {
    render(<StackingMark label="Valence" />);

    expect(screen.getByRole("img", { name: "Valence" })).toBeInTheDocument();
  });

  it("is hidden from assistive technology where it has no name", () => {
    const { container } = render(<StackingMark />);

    expect(container.firstElementChild).toHaveAttribute("aria-hidden", "true");
  });

  it("only moves for somebody who has not asked for less motion", () => {
    const { container } = render(<StackingMark />);
    const layers = [...(container.firstElementChild?.children ?? [])];

    layers.forEach((layer) => {
      expect(layer.className).toContain("motion-safe:animate-[v-stacking-drop");
    });
  });

  it("keeps its looping animation once told to stop, so it settles rather than starting again", () => {
    const { container, rerender } = render(<StackingMark isLooping />);

    rerender(<StackingMark />);

    expect(container.firstElementChild?.firstElementChild?.className).toContain(
      "v-stacking-loop-base",
    );
  });

  it("stays still once it has come to rest, though less motion stops being asked for", () => {
    const query = Object.assign(new EventTarget(), { matches: true });

    vi.stubGlobal("matchMedia", () => query);

    const { container, rerender } = render(<StackingMark isLooping />);
    const base = container.firstElementChild?.firstElementChild;

    rerender(<StackingMark />);
    act(() => {
      query.matches = false;
      query.dispatchEvent(new Event("change"));
    });
    expect(base?.className).not.toContain("v-stacking");

    rerender(<StackingMark isLooping />);
    expect(base?.className).toContain("v-stacking-loop-base");
  });
});
