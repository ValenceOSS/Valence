import { act, render, screen } from "@testing-library/react";
import { useRef } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { NothingIntersects } from "@ValenceLabs/core/testing/NothingIntersects";
import { useReached } from "@ValenceLabs/core/functions/useReached";

const WINDOW_BOTTOM = 800;

let tell: (isIntersecting: boolean, top: number) => void = () => undefined;

beforeEach(() => {
  vi.stubGlobal(
    "IntersectionObserver",
    class extends NothingIntersects {
      constructor(told: IntersectionObserverCallback) {
        super();
        tell = (isIntersecting, top) => {
          const box = DOMRect.fromRect({ x: 0, y: top, width: 100, height: 100 });

          act(() => {
            told(
              [
                {
                  boundingClientRect: box,
                  intersectionRatio: isIntersecting ? 1 : 0,
                  intersectionRect: box,
                  isIntersecting,
                  rootBounds: DOMRect.fromRect({ width: 100, height: WINDOW_BOTTOM }),
                  target: document.body,
                  time: 0,
                },
              ],
              this,
            );
          });
        };
      }
    },
  );
});

afterEach(() => {
  vi.unstubAllGlobals();
});

/**
 * Says whether the hook counts its element as reached.
 */
const Watched = () => {
  const ref = useRef<HTMLDivElement>(null);

  return <div ref={ref}>{useReached(ref) ? "reached" : "not reached"}</div>;
};

describe("useReached", () => {
  it("is reached once it comes into view, and not before", () => {
    render(<Watched />);
    expect(screen.getByText("not reached")).toBeInTheDocument();

    tell(true, 400);
    expect(screen.getByText("reached")).toBeInTheDocument();
  });

  it("stays reached once the page has scrolled on past it", () => {
    render(<Watched />);
    tell(true, 400);
    tell(false, -400);

    expect(screen.getByText("reached")).toBeInTheDocument();
  });

  it("is put back once it leaves by the bottom of the window", () => {
    render(<Watched />);
    tell(true, 400);
    tell(false, WINDOW_BOTTOM + 200);

    expect(screen.getByText("not reached")).toBeInTheDocument();
  });
});
