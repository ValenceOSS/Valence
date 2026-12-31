import { act, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { AvatarTimelinePage } from "@ValenceLabsSite/pages/AvatarTimelinePage";

afterEach(() => {
  vi.useRealTimers();
});

describe("AvatarTimelinePage", () => {
  it("moves the party along as it plays", () => {
    vi.useFakeTimers();
    render(<AvatarTimelinePage />);
    expect(screen.getAllByText("40:12").length).toBeGreaterThan(0);
    act(() => {
      vi.advanceTimersByTime(1000);
    });
    expect(screen.getAllByText("40:13").length).toBeGreaterThan(0);
  });
});
