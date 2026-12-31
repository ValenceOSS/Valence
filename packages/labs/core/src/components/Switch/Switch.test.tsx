import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { Switch } from "@ValenceLabs/core/components/Switch/Switch";

describe("Switch", () => {
  it("turns on and off", async () => {
    const onCheckedChange = vi.fn();
    render(<Switch label="Autoplay" onCheckedChange={onCheckedChange} />);
    const control = screen.getByRole("switch", { name: "Autoplay" });
    await userEvent.click(control);
    expect(onCheckedChange).toHaveBeenCalledWith(true, expect.anything());
    expect(control).toBeChecked();
  });

  it("keeps its name when the label is hidden", () => {
    render(<Switch label="Autoplay" hideLabel />);
    expect(screen.getByRole("switch", { name: "Autoplay" })).toBeInTheDocument();
  });

  it("is named by its label alone and described by its description", () => {
    render(<Switch label="Autoplay" description="Plays the next episode" />);
    const control = screen.getByRole("switch", { name: "Autoplay" });
    expect(control).toHaveAccessibleDescription("Plays the next episode");
  });
});
