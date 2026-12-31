import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { HistoryRow } from "@ValenceScreens/components/HistoryPanel/components/HistoryRow/HistoryRow";

const ROW = {
  name: "Severance",
  under: "Pilot",
  said: "Yesterday · 42 min watched",
  isFinished: false,
  artwork: null,
};

const CARRY_ON = { label: "Resume from 22:00", fraction: 0.4, onPlay: vi.fn() };

describe("HistoryRow", () => {
  it("offers no Start again for something not left part way", () => {
    render(<HistoryRow {...ROW} carryOn={{ ...CARRY_ON, fraction: null }} onForget={vi.fn()} />);

    expect(screen.queryByRole("button", { name: "Start again" })).toBeNull();
  });

  it("carries on with it, starts it again, or removes it", async () => {
    const onAction = vi.fn();
    const onStartAgain = vi.fn();
    const onForget = vi.fn();

    render(
      <HistoryRow
        {...ROW}
        carryOn={{ ...CARRY_ON, onPlay: onAction, onStartAgain }}
        onForget={onForget}
      />,
    );

    await userEvent.click(screen.getByRole("button", { name: /Resume from 22:00/u }));
    await userEvent.click(screen.getByRole("button", { name: "Start again" }));
    await userEvent.click(screen.getByRole("button", { name: "Remove Severance" }));

    expect(onAction).toHaveBeenCalled();
    expect(onStartAgain).toHaveBeenCalled();
    expect(onForget).toHaveBeenCalled();
  });
});
