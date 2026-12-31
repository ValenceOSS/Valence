import { render } from "@testing-library/react";
import { useRef } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { useScrollHeldAsItShrinks } from "@ValenceScreens/scrolling/useScrollHeldAsItShrinks";

let told: () => void = () => undefined;

/**
 * A list scrolled to its end, whose content is as tall as asked.
 */
const List = ({ contentHeight }: { contentHeight: number }) => {
  const scroller = useRef<HTMLDivElement>(null);
  const content = useRef<HTMLDivElement>(null);
  const spacer = useRef<HTMLDivElement>(null);

  useScrollHeldAsItShrinks({ scroller, content, spacer });

  return (
    <div ref={scroller} data-testid="scroller" data-content={contentHeight}>
      <div ref={content} />
      <div ref={spacer} data-testid="spacer" />
    </div>
  );
};

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe("useScrollHeldAsItShrinks", () => {
  it("keeps room at the end to hold the place when what is held gets shorter", () => {
    vi.stubGlobal(
      "ResizeObserver",
      class {
        constructor(callback: () => void) {
          told = callback;
        }

        observe() {
          return undefined;
        }

        disconnect() {
          return undefined;
        }
      },
    );
    vi.spyOn(HTMLElement.prototype, "clientHeight", "get").mockReturnValue(400);
    vi.spyOn(HTMLElement.prototype, "offsetHeight", "get").mockImplementation(function (
      this: HTMLElement,
    ) {
      return Number.parseFloat(this.style.height || "0");
    });

    const drawn = render(<List contentHeight={1000} />);
    const scroller = drawn.getByTestId("scroller");
    let contentHeight = 1000;

    vi.spyOn(scroller, "scrollHeight", "get").mockImplementation(
      () => contentHeight + Number.parseFloat(drawn.getByTestId("spacer").style.height || "0"),
    );
    scroller.scrollTop = 600;
    scroller.dispatchEvent(new Event("scroll"));

    contentHeight = 850;
    told();

    expect(drawn.getByTestId("spacer").style.height).toBe("150px");
  });
});
