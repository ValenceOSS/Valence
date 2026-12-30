import { render, screen, waitFor } from "@testing-library/react";
import { act } from "react";
import { describe, expect, it, vi } from "vitest";
import type { ReactNode } from "react";
import type * as MotionReact from "motion/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { CacheScope } from "@ValenceClient/testing/CacheScope";
import { appearanceQueries } from "@ValenceClient/query/appearanceQueries";
import { BrandMark } from "./BrandMark";

const flight = vi.hoisted(() => ({ stalls: false }));

vi.mock("motion/react", async () => {
  const actual = await vi.importActual<typeof MotionReact>("motion/react");
  const span = ({
    layoutId,
    className,
    children,
    onLayoutAnimationStart,
  }: {
    layoutId?: string;
    className?: string;
    children?: ReactNode;
    onLayoutAnimationStart?: () => void;
  }) => (
    <span
      data-layout-id={layoutId}
      className={className}
      ref={() => {
        if (flight.stalls) onLayoutAnimationStart?.();
      }}
    >
      {children}
    </span>
  );

  return { ...actual, motion: { span } };
});

describe("BrandMark", () => {
  it("names Valence once to somebody listening", () => {
    render(<BrandMark hasMark marksPlace="valence-mark" />, { wrapper: CacheScope });

    expect(screen.getByText("Valence")).toHaveClass("sr-only");
  });

  it("writes the word beside the mark, letter by letter", () => {
    const { container } = render(<BrandMark hasMark marksPlace="valence-mark" />, {
      wrapper: CacheScope,
    });

    const letters = [...container.querySelectorAll("span.inline-block")].filter(
      (letter) => letter.textContent !== "",
    );

    expect(letters.map((letter) => letter.textContent).join("")).toBe("Valence");
    expect(letters).toHaveLength("Valence".length);
  });

  it("lets go of the place it travels under once it has landed, so a new page never sends it flying", async () => {
    const { container } = render(<BrandMark hasMark marksPlace="valence-mark" />, {
      wrapper: CacheScope,
    });

    await waitFor(() => {
      expect(container.querySelector('[data-layout-id="valence-mark"]')).toBeNull();
    });
  });

  it("lands anyway where its flight in is cut short and never says it finished", () => {
    vi.useFakeTimers();
    flight.stalls = true;
    const { container } = render(<BrandMark hasMark marksPlace="valence-mark" />, {
      wrapper: CacheScope,
    });
    act(() => {
      vi.advanceTimersByTime(100);
    });
    expect(container.querySelector('[data-layout-id="valence-mark"]')).not.toBeNull();

    act(() => {
      vi.advanceTimersByTime(2000);
    });
    expect(container.querySelector('[data-layout-id="valence-mark"]')).toBeNull();
    flight.stalls = false;
    vi.useRealTimers();
  });

  it("keeps the mark hidden where it is still on its way from elsewhere", () => {
    const { container } = render(<BrandMark hasMark={false} marksPlace="valence-mark" />, {
      wrapper: CacheScope,
    });

    expect(container.querySelector("span.opacity-0")).not.toBeNull();
  });

  it("arrives already stacked where a screen held over the app was seen stacking it", () => {
    const { container, rerender } = render(
      <BrandMark hasMark={false} marksPlace="valence-mark" />,
      { wrapper: CacheScope },
    );

    rerender(<BrandMark hasMark marksPlace="valence-mark" />);

    expect(container.innerHTML).not.toContain("v-stacking-drop");
  });

  it("writes the word large in the bar, and smaller where a sidebar asks", () => {
    const { container, rerender } = render(<BrandMark hasMark marksPlace="valence-mark" />, {
      wrapper: CacheScope,
    });
    const word = () => container.querySelector("span.whitespace-pre");

    expect(word()).toHaveClass("text-xl");

    rerender(<BrandMark hasMark marksPlace="valence-mark" size="sm" />);

    expect(word()).toHaveClass("text-base");
  });

  it("sets a display name so devtools can identify it", () => {
    expect(BrandMark.displayName).toBe("BrandMark");
  });

  it("wears the server’s own name, where an administrator gave it one", async () => {
    const cache = new QueryClient();

    cache.setQueryData(appearanceQueries.appearance().queryKey, {
      roundness: "default",
      brand: { name: "Home Cinema", accent: null, description: null, logo: null },
    });

    render(
      <QueryClientProvider client={cache}>
        <BrandMark hasMark marksPlace="valence-mark" />
      </QueryClientProvider>,
    );

    expect(await screen.findAllByText("Home Cinema")).not.toHaveLength(0);
  });
});
