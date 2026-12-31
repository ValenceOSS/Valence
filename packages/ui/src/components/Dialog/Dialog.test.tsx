import { act, fireEvent, render, screen } from "@testing-library/react";
import userEvent, { PointerEventsCheckLevel } from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import { forgetPageCovers, isPageCovered } from "@ValenceUI/pageCover";
import { Dialog } from "@ValenceUI/Dialog";

afterEach(() => {
  forgetPageCovers();
});

/**
 * Ends an animation on an element the way React hears it here: jsdom has no `AnimationEvent`, so
 * React listens for the end of one under its webkit name.
 */
const endAnimation = (element: Element) => {
  fireEvent(element, new Event("webkitAnimationEnd", { bubbles: true }));
};

describe("Dialog", () => {
  it("stands over the page while it is open, and stands down on the way out", () => {
    const { rerender } = render(
      <Dialog label="Arrival" isOpen onClose={vi.fn()}>
        <p>Details</p>
      </Dialog>,
    );

    expect(isPageCovered()).toBe(true);

    rerender(
      <Dialog label="Arrival" isOpen={false} onClose={vi.fn()}>
        <p>Details</p>
      </Dialog>,
    );

    expect(isPageCovered()).toBe(false);
  });

  it("closes on escape, which is what everyone tries first", async () => {
    const onClose = vi.fn();
    const user = userEvent.setup();
    render(
      <Dialog label="Arrival" isOpen onClose={onClose}>
        <p>Details</p>
      </Dialog>,
    );

    await user.keyboard("{Escape}");

    expect(onClose).toHaveBeenCalled();
  });

  it("stays open for a press on chrome that stays over dialogs, and closes for one anywhere else", async () => {
    const onClose = vi.fn();
    const user = userEvent.setup({ pointerEventsCheck: PointerEventsCheckLevel.Never });

    render(
      <>
        <div data-over-dialogs>
          <span>Back</span>
        </div>
        <span>Elsewhere</span>
        <Dialog label="Arrival" isOpen onClose={onClose}>
          <p>Details</p>
        </Dialog>
      </>,
    );

    await new Promise((settled) => {
      setTimeout(settled, 0);
    });
    await user.click(screen.getByText("Back"));

    expect(onClose).not.toHaveBeenCalled();

    await user.click(screen.getByText("Elsewhere"));

    expect(onClose).toHaveBeenCalledOnce();
  });

  it("stays open for a press anywhere outside it, or Escape, while it holds unsaved choices", async () => {
    const onClose = vi.fn();
    const user = userEvent.setup({ pointerEventsCheck: PointerEventsCheckLevel.Never });

    render(
      <>
        <span>Elsewhere</span>
        <Dialog label="Arrival" isOpen onClose={onClose} holdsOutsideClicks>
          <p>Details</p>
        </Dialog>
      </>,
    );

    await new Promise((settled) => {
      setTimeout(settled, 0);
    });
    await user.click(screen.getByText("Elsewhere"));
    await user.keyboard("{Escape}");

    expect(onClose).not.toHaveBeenCalled();
  });

  it("drops the movement, but not the fade, when movement is unwelcome", () => {
    render(
      <Dialog label="Arrival" isOpen onClose={vi.fn()}>
        <p>Details</p>
      </Dialog>,
    );

    expect(screen.getByRole("dialog", { name: "Arrival" }).className).toContain(
      "motion-reduce:duration-[var(--duration-instant)]",
    );
  });

  it("is marked as arrived once its arrival has played, and not before", () => {
    render(
      <Dialog label="Arrival" isOpen onClose={vi.fn()}>
        <p>Details</p>
      </Dialog>,
    );

    const panel = screen.getByRole("dialog", { name: "Arrival" });

    expect(panel).not.toHaveAttribute("data-arrived");

    endAnimation(screen.getByText("Details"));

    expect(panel).not.toHaveAttribute("data-arrived");

    endAnimation(panel);

    expect(panel).toHaveAttribute("data-arrived");
  });

  it("arrives afresh each time it opens", () => {
    const { rerender } = render(
      <Dialog label="Arrival" isOpen onClose={vi.fn()}>
        <p>Details</p>
      </Dialog>,
    );

    endAnimation(screen.getByRole("dialog", { name: "Arrival" }));
    rerender(
      <Dialog label="Arrival" isOpen={false} onClose={vi.fn()}>
        <p>Details</p>
      </Dialog>,
    );
    rerender(
      <Dialog label="Arrival" isOpen onClose={vi.fn()}>
        <p>Details</p>
      </Dialog>,
    );

    expect(screen.getByRole("dialog", { name: "Arrival" })).not.toHaveAttribute("data-arrived");
  });

  describe("in fullscreen", () => {
    /**
     * Says an element is fullscreen the way a browser reports it.
     */
    const goFullscreen = (element: Element | null) => {
      Object.defineProperty(document, "fullscreenElement", {
        configurable: true,
        value: element,
        writable: true,
      });

      act(() => {
        document.dispatchEvent(new Event("fullscreenchange"));
      });
    };

    afterEach(() => {
      goFullscreen(null);
    });

    it("lands on the fullscreen element though it is rendered outside that tree", () => {
      const stage = document.createElement("div");

      document.body.append(stage);
      goFullscreen(stage);

      render(
        <Dialog label="Arrival" isOpen onClose={vi.fn()}>
          <p>Details</p>
        </Dialog>,
      );

      expect(stage.contains(screen.getByText("Details"))).toBe(true);
    });

    it("goes back to the body when nothing is fullscreen", () => {
      const stage = document.createElement("div");

      document.body.append(stage);

      render(
        <Dialog label="Arrival" isOpen onClose={vi.fn()}>
          <p>Details</p>
        </Dialog>,
      );

      expect(stage.contains(screen.getByText("Details"))).toBe(false);
      expect(document.body.contains(screen.getByText("Details"))).toBe(true);
    });
  });
});
