import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { GradientTile } from "@ValenceLabs/core/components/GradientTile/GradientTile";

describe("GradientTile", () => {
  it("offers each end of the gradient as a swatch of its colour", () => {
    render(<GradientTile from="#111111" to="#eeeeee" onChange={vi.fn()} />);

    expect(screen.getByRole("button", { name: "Top colour, #111111" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Bottom colour, #eeeeee" })).toBeInTheDocument();
    expect(screen.queryByRole("textbox")).not.toBeInTheDocument();
  });

  it("hands over both colours when one changes", async () => {
    const onChange = vi.fn();

    render(<GradientTile from="#111111" to="#336699" onChange={onChange} />);

    await userEvent.click(screen.getByRole("button", { name: "Bottom colour, #336699" }));
    await userEvent.click(await screen.findByRole("slider", { name: "Hue" }));
    await userEvent.keyboard("{ArrowRight}");

    expect(onChange).toHaveBeenCalled();
    expect(onChange.mock.lastCall?.[0]).toBe("#111111");
    expect(onChange.mock.lastCall?.[1]).not.toBe("#336699");
  });
});
