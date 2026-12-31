import { render, screen } from "@testing-library/react";
import { Share } from "@keyline-icons/react";
import { describe, expect, it, vi } from "vitest";
import { RoundActions } from "@ValenceScreens/components/RoundActions/RoundActions";
import type { RoundAction } from "@ValenceScreens/components/RoundActions/RoundActions.types";

const actionsOf = (count: number, onChoose = vi.fn()): RoundAction[] =>
  Array.from({ length: count }, (_, at) => ({
    id: `action-${String(at)}`,
    label: `Action ${String(at)}`,
    icon: Share,
    onChoose,
  }));

describe("RoundActions", () => {
  it("folds the rest into a menu where there are more than fit", () => {
    render(<RoundActions label="More to do" actions={actionsOf(7)} />);

    expect(screen.getByRole("button", { name: "Action 3" })).toBeTruthy();
    expect(screen.queryByRole("button", { name: "Action 4" })).toBeNull();
    expect(screen.getByRole("button", { name: "More to do" })).toBeTruthy();
  });

  it("names each button by its action, in a tooltip rather than a word beside it", () => {
    render(<RoundActions label="More to do" actions={actionsOf(2)} />);

    expect(screen.getByRole("button", { name: "Action 0" })).toBeTruthy();
    expect(screen.queryByText("Action 0")).toBeNull();
  });
});
