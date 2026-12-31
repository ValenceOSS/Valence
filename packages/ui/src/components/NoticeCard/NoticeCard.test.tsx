import { act, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import { NoticeCard } from "@ValenceUI/NoticeCard";

afterEach(() => {
  vi.useRealTimers();
});

describe("NoticeCard", () => {
  it("does its one action and goes away", async () => {
    const onPress = vi.fn();
    const onDismiss = vi.fn();

    render(
      <NoticeCard
        tone="worked"
        title="Removed"
        action={{ label: "Undo", onPress }}
        onDismiss={onDismiss}
      />,
    );

    await userEvent.click(screen.getByRole("button", { name: "Undo" }));

    expect(onPress).toHaveBeenCalled();
    expect(onDismiss).toHaveBeenCalled();
  });

  it("counts down to when it closes", () => {
    vi.useFakeTimers();

    render(<NoticeCard tone="info" title="Hello" countdown={{ seconds: 3 }} onDismiss={vi.fn()} />);

    expect(screen.getByText("This message will close in")).toBeInTheDocument();
    expect(screen.getByText("3 seconds")).toBeInTheDocument();

    act(() => {
      vi.advanceTimersByTime(2000);
    });

    expect(screen.getByText("1 second")).toBeInTheDocument();

    act(() => {
      vi.advanceTimersByTime(5000);
    });

    expect(screen.getByText("0 seconds")).toBeInTheDocument();
  });

  it("holds the count while the pointer rests on it, as the toast itself waits", () => {
    vi.useFakeTimers();

    const { container } = render(
      <NoticeCard tone="info" title="Hello" countdown={{ seconds: 3 }} onDismiss={vi.fn()} />,
    );
    const card = container.firstElementChild;

    if (card === null) {
      throw new Error("No card was drawn.");
    }

    act(() => {
      card.dispatchEvent(new PointerEvent("pointerenter"));
    });

    act(() => {
      vi.advanceTimersByTime(2000);
    });

    expect(screen.getByText("3 seconds")).toBeInTheDocument();

    act(() => {
      card.dispatchEvent(new PointerEvent("pointerleave"));
    });

    act(() => {
      vi.advanceTimersByTime(1000);
    });

    expect(screen.getByText("2 seconds")).toBeInTheDocument();
  });

  it("says what happens when the count runs out, where it is told", () => {
    render(
      <NoticeCard
        tone="failed"
        title="Deleting"
        countdown={{ seconds: 5, lead: "Deleting for good in" }}
        onDismiss={vi.fn()}
      />,
    );

    expect(screen.getByText("Deleting for good in")).toBeInTheDocument();
    expect(screen.getByText("5 seconds")).toHaveClass("text-danger");
  });
});
