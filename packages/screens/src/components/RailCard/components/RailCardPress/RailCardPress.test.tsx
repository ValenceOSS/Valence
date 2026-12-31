import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { RailCardPress } from "@ValenceScreens/components/RailCard/components/RailCardPress/RailCardPress";

describe("RailCardPress", () => {
  it("is a link where the card has an address, and still tells its caller", async () => {
    const onSelect = vi.fn();

    render(
      <RailCardPress href="/films/heat" onSelect={onSelect}>
        Heat
      </RailCardPress>,
    );

    const link = screen.getByRole("link", { name: "Heat" });

    expect(link).toHaveAttribute("href", "/films/heat");

    await userEvent.click(link);

    expect(onSelect).toHaveBeenCalledOnce();
  });
});
