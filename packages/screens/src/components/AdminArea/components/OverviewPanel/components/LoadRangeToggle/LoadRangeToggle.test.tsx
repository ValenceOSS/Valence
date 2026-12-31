import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { LoadRangeToggle } from "@ValenceScreens/components/AdminArea/components/OverviewPanel/components/LoadRangeToggle/LoadRangeToggle";

const MENU = "Load time range";

describe("LoadRangeToggle", () => {
  it("offers the last minute alongside every persisted range, the chosen one checked", async () => {
    const user = userEvent.setup();

    render(<LoadRangeToggle value="3d" onChange={vi.fn()} />);

    await user.click(screen.getByRole("button", { name: MENU }));

    expect(await screen.findByRole("menuitemradio", { name: "Last minute" })).toBeInTheDocument();
    expect(screen.getByRole("menuitemradio", { name: "Last 24 hours" })).toBeInTheDocument();
    expect(screen.getByRole("menuitemradio", { name: "Last 7 days" })).toBeInTheDocument();
    expect(screen.getByRole("menuitemradio", { name: "Last 3 days" })).toHaveAttribute(
      "aria-checked",
      "true",
    );
  });
});
