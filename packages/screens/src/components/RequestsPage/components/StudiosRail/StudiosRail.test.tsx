import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { StudiosRail } from "@ValenceScreens/components/RequestsPage/components/StudiosRail/StudiosRail";

const STUDIOS = [
  {
    id: "2",
    name: "Walt Disney Pictures",
    logoUrl: "https://image/disney.png",
    lightLogoUrl: "https://image/disney-light.png",
  },
  { id: "420", name: "Marvel Studios", logoUrl: null, lightLogoUrl: null },
];

describe("StudiosRail", () => {
  it("draws a studio as its mark, and one without a mark as its name", async () => {
    const onOpen = vi.fn();

    render(<StudiosRail studios={STUDIOS} onOpen={onOpen} />);

    expect(screen.getAllByRole("img", { name: "Walt Disney Pictures" })).not.toHaveLength(0);
    expect(screen.getByText("Marvel Studios")).toBeInTheDocument();

    await userEvent.click(screen.getByRole("button", { name: "Marvel Studios" }));

    expect(onOpen).toHaveBeenCalledWith("420");
  });
});
