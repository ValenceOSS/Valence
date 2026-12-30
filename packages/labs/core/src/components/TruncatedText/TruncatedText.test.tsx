import { act, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import { TruncatedText } from "./TruncatedText";

const NAME = "A rather long name for a device";

/**
 * Makes every element measure as given.
 *
 * @param scrollWidth - How wide the words are.
 * @param clientWidth - How much room there is for them.
 */
const measuring = (scrollWidth: number, clientWidth: number) => {
  vi.spyOn(HTMLElement.prototype, "scrollWidth", "get").mockReturnValue(scrollWidth);
  vi.spyOn(HTMLElement.prototype, "clientWidth", "get").mockReturnValue(clientWidth);
};

/**
 * Rests the pointer on the words for longer than a tooltip waits before it appears.
 *
 * @returns Every copy of the words beyond the line itself, which is to say every tooltip.
 */
const restOnTheWords = async () => {
  const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });

  await user.hover(screen.getByText(NAME));
  act(() => {
    vi.advanceTimersByTime(1000);
  });

  return screen.queryAllByText(NAME).slice(1);
};

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

describe("TruncatedText", () => {
  it("says the whole of itself in a tooltip where it has been cut short", async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    measuring(300, 100);

    render(<TruncatedText text={NAME} />);

    expect(await restOnTheWords()).not.toHaveLength(0);
  });

  it("adds no tooltip where the words fit, since it would only repeat them", async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    measuring(100, 100);

    render(<TruncatedText text={NAME} />);

    expect(await restOnTheWords()).toHaveLength(0);
  });

  it("ends in an ellipsis rather than wrapping where it runs out of room", () => {
    render(<TruncatedText text={NAME} className="text-sm" />);

    expect(screen.getByText(NAME)).toHaveClass("truncate", "text-sm");
  });

  it("keeps the end in view and cuts the middle when asked to", () => {
    render(<TruncatedText text="Q4-board-deck-final-v3.pdf" keepEnd={10} />);

    expect(screen.getByLabelText("Q4-board-deck-final-v3.pdf")).toBeInTheDocument();
    expect(screen.getByText("nal-v3.pdf")).toHaveClass("shrink-0");
    expect(screen.getByText("Q4-board-deck-fi")).toHaveClass("truncate");
  });

  it("sets a display name so devtools can identify it", () => {
    expect(TruncatedText.displayName).toBe("TruncatedText");
  });
});
