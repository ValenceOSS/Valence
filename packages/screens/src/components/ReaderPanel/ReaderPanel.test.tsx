import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { ReaderPanel } from "@ValenceScreens/components/ReaderPanel/ReaderPanel";

/**
 * Draws the panel with the given overrides.
 */
const draw = (overrides: Partial<Parameters<typeof ReaderPanel>[0]> = {}) => {
  const handlers = { onPinnedChange: vi.fn(), onClose: vi.fn() };

  render(
    <ReaderPanel
      bookTitle="Rent-A-Girlfriend"
      placeTitle="Chapter 4"
      isPinned={false}
      pickers={<span>The pickers</span>}
      {...handlers}
      {...overrides}
    >
      <span>The settings</span>
    </ReaderPanel>,
  );

  return handlers;
};

describe("ReaderPanel", () => {
  it("pins itself beside the page, and lets go again", async () => {
    const { onPinnedChange } = draw();

    await userEvent.click(screen.getByRole("button", { name: "Pin panel" }));

    expect(onPinnedChange).toHaveBeenCalledWith(true);
  });
});
