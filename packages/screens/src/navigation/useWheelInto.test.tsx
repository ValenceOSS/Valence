import { render, screen } from "@testing-library/react";
import { useRef } from "react";
import { describe, expect, it, vi } from "vitest";
import { useWheelInto } from "@ValenceScreens/navigation/useWheelInto";

const Page = () => {
  const holder = useRef<HTMLDivElement>(null);

  useWheelInto(holder);

  return (
    <>
      <nav>Bar</nav>
      <div ref={holder}>
        <header>Heading</header>
        <div data-slot="scroll-fade">Cards</div>
      </div>
      <div role="menu">Menu</div>
    </>
  );
};

const boxOf = () => {
  const box = screen.getByText("Cards");
  const scrollBy = vi.fn();

  box.scrollBy = scrollBy;

  return scrollBy;
};

describe("useWheelInto", () => {
  it("scrolls the box for a wheel turned anywhere else on the page", () => {
    render(<Page />);
    const scrollBy = boxOf();

    screen.getByText("Bar").dispatchEvent(new WheelEvent("wheel", { deltaY: 120, bubbles: true }));
    screen
      .getByText("Heading")
      .dispatchEvent(new WheelEvent("wheel", { deltaY: 3, deltaMode: 1, bubbles: true }));

    expect(scrollBy).toHaveBeenNthCalledWith(1, { top: 120, left: 0 });
    expect(scrollBy).toHaveBeenNthCalledWith(2, { top: 48, left: 0 });
  });

  it("leaves a wheel over the box, or over a menu, to scroll that", () => {
    render(<Page />);
    const scrollBy = boxOf();

    screen
      .getByText("Cards")
      .dispatchEvent(new WheelEvent("wheel", { deltaY: 120, bubbles: true }));
    screen.getByText("Menu").dispatchEvent(new WheelEvent("wheel", { deltaY: 120, bubbles: true }));

    expect(scrollBy).not.toHaveBeenCalled();
  });

  it("leaves a pinch to zoom alone", () => {
    render(<Page />);
    const scrollBy = boxOf();

    screen
      .getByText("Bar")
      .dispatchEvent(new WheelEvent("wheel", { deltaY: 120, ctrlKey: true, bubbles: true }));

    expect(scrollBy).not.toHaveBeenCalled();
  });
});
