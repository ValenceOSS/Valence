import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { Checkbox } from "@ValenceLabs/core/components/Checkbox/Checkbox";

describe("Checkbox", () => {
  it("ticks when pressed", async () => {
    const onCheckedChange = vi.fn();
    render(<Checkbox label="Include specials" onCheckedChange={onCheckedChange} />);
    await userEvent.click(screen.getByRole("checkbox", { name: "Include specials" }));
    expect(onCheckedChange).toHaveBeenCalledWith(true, expect.anything());
    expect(screen.getByRole("checkbox", { name: "Include specials" })).toBeChecked();
  });

  it("keeps its name when the label is hidden", () => {
    render(<Checkbox label="Select row" hideLabel />);
    expect(screen.getByRole("checkbox", { name: "Select row" })).toBeInTheDocument();
  });
});
