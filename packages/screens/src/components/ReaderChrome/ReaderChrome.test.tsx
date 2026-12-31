import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import { ReaderChrome } from "@ValenceScreens/components/ReaderChrome/ReaderChrome";

/**
 * Draws the chrome around a page, with the given overrides.
 */
const draw = (overrides: Partial<Parameters<typeof ReaderChrome>[0]> = {}) => {
  const handlers = {
    onForward: vi.fn(),
    onBack: vi.fn(),
    onClose: vi.fn(),
    onToggle: vi.fn(),
  };

  render(
    <ReaderChrome
      title="Emma"
      place="Chapter I."
      isShown
      isRightToLeft={false}
      actions={<span>The menus</span>}
      footer={<span>The footer</span>}
      {...handlers}
      {...overrides}
    >
      <p>The page</p>
    </ReaderChrome>,
  );

  return handlers;
};

afterEach(() => {
  Reflect.deleteProperty(document, "fullscreenEnabled");
});

describe("ReaderChrome", () => {
  it("turns on from the right edge and back from the left in a book read left to right", async () => {
    const { onForward, onBack } = draw();

    await userEvent.click(screen.getByRole("button", { name: "Next page" }));
    await userEvent.click(screen.getByRole("button", { name: "Previous page" }));

    expect(onForward).toHaveBeenCalledTimes(1);
    expect(onBack).toHaveBeenCalledTimes(1);
  });

  it("swaps the edges for a book read right to left", async () => {
    const { onForward } = draw({ isRightToLeft: true });
    const [left] = screen.getAllByRole("button", { name: /page/ });

    expect(left).toHaveAccessibleName("Next page");

    if (left !== undefined) {
      await userEvent.click(left);
    }

    expect(onForward).toHaveBeenCalled();
  });

  it("puts the bars away or brings them back when the page itself is clicked", async () => {
    const { onToggle } = draw();

    await userEvent.click(screen.getByText("The page"));

    expect(onToggle).toHaveBeenCalledOnce();
  });

  it("leaves the bars alone when a control on the page is pressed", async () => {
    const { onToggle } = draw();

    await userEvent.click(screen.getByRole("button", { name: "Next page" }));

    expect(onToggle).not.toHaveBeenCalled();
  });

  it("has no edges to turn from where the page is a strip to scroll", () => {
    draw({ isScrolling: true });

    expect(screen.queryByRole("button", { name: "Next page" })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Previous page" })).not.toBeInTheDocument();
  });
  it("offers no full screen where the browser will not allow it", () => {
    Object.defineProperty(document, "fullscreenEnabled", { configurable: true, value: false });
    draw();

    expect(screen.queryByRole("button", { name: "Full screen" })).not.toBeInTheDocument();
  });

  it("offers to fill the screen where the browser will allow it", () => {
    Object.defineProperty(document, "fullscreenEnabled", { configurable: true, value: true });
    draw();

    expect(screen.getByRole("button", { name: "Full screen" })).toBeInTheDocument();
  });

  it("draws an arrow in each edge, faded with the bars but still pressable", async () => {
    const { onForward } = draw({ isShown: false });

    const next = screen.getByRole("button", { name: "Next page" });

    expect(next.querySelector("svg")).toHaveClass("opacity-0");

    await userEvent.click(next);

    expect(onForward).toHaveBeenCalledOnce();
  });

  it("bookmarks the page showing", async () => {
    const onMark = vi.fn();

    draw({ mark: { isMarked: false, onMark } });

    const button = screen.getByRole("button", { name: "Bookmark this page" });

    expect(button).not.toHaveAttribute("aria-pressed");

    await userEvent.click(button);

    expect(onMark).toHaveBeenCalledTimes(1);
  });

  it("offers to remove the bookmark on a page that has one", async () => {
    const onMark = vi.fn();

    draw({ mark: { isMarked: true, onMark } });

    const button = screen.getByRole("button", { name: "Remove bookmark" });

    expect(button).toHaveAttribute("aria-pressed", "true");

    await userEvent.click(button);

    expect(onMark).toHaveBeenCalledTimes(1);
  });
});
