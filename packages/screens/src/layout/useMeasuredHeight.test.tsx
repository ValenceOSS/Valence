import { act, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { useMeasuredHeight } from "@ValenceScreens/layout/useMeasuredHeight";

let report: ((entries: { contentRect: { height: number } }[]) => void) | null = null;
const disconnect = vi.fn();

/**
 * Draws its own measured height, so a test can read it.
 *
 * @returns The height as text.
 */
const Measured = () => {
  const { ref, height } = useMeasuredHeight();

  return <div ref={ref}>{height === null ? "unmeasured" : height.toString()}</div>;
};

afterEach(() => {
  vi.unstubAllGlobals();
  report = null;
});

describe("useMeasuredHeight", () => {
  it("has no height until the element is measured, then follows it", () => {
    vi.stubGlobal(
      "ResizeObserver",
      class {
        constructor(callback: typeof report) {
          report = callback;
        }

        observe = vi.fn();

        disconnect = disconnect;
      },
    );

    const { unmount } = render(<Measured />);

    expect(screen.getByText("unmeasured")).toBeInTheDocument();

    act(() => {
      report?.([{ contentRect: { height: 180.6 } }]);
    });

    expect(screen.getByText("180")).toBeInTheDocument();

    unmount();

    expect(disconnect).toHaveBeenCalled();
  });

  it("stays unmeasured where nothing can measure it", () => {
    vi.stubGlobal("ResizeObserver", undefined);

    render(<Measured />);

    expect(screen.getByText("unmeasured")).toBeInTheDocument();
  });
});
