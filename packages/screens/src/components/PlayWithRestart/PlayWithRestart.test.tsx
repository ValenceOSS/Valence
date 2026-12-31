import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { PlayWithRestart } from "@ValenceScreens/components/PlayWithRestart/PlayWithRestart";

describe("PlayWithRestart", () => {
  it("shuffles the episodes from a segment of its own", async () => {
    const onShuffle = vi.fn();

    render(
      <PlayWithRestart onShuffle={onShuffle}>
        <span>Play</span>
      </PlayWithRestart>,
    );
    await userEvent.click(screen.getByRole("button", { name: "Shuffle episodes" }));

    expect(onShuffle).toHaveBeenCalledOnce();
  });
});
