import { fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { PinPad } from "@ValenceUI/PinPad";

describe("PinPad", () => {
  it("takes the last digit away", async () => {
    const onDelete = vi.fn();
    const user = userEvent.setup({ delay: null });

    render(<PinPad onDigit={vi.fn()} onDelete={onDelete} isDisabled={false} />);

    await user.click(screen.getByRole("button", { name: "Delete" }));

    expect(onDelete).toHaveBeenCalledTimes(1);
  });

  it("takes nothing while a PIN is being checked", async () => {
    const onDigit = vi.fn();
    const onDelete = vi.fn();
    const user = userEvent.setup({ delay: null });

    render(<PinPad onDigit={onDigit} onDelete={onDelete} isDisabled />);

    expect(screen.getByRole("button", { name: "5" })).toBeDisabled();
    expect(screen.getByRole("button", { name: "Delete" })).toBeDisabled();

    await user.click(screen.getByRole("button", { name: "5" }));
    await user.click(screen.getByRole("button", { name: "Delete" }));

    expect(onDigit).not.toHaveBeenCalled();
    expect(onDelete).not.toHaveBeenCalled();
  });

  it("leaves the focus where it was when a key is pressed", () => {
    render(<PinPad onDigit={vi.fn()} onDelete={vi.fn()} isDisabled={false} />);

    expect(fireEvent.pointerDown(screen.getByRole("button", { name: "3" }))).toBe(false);
    expect(fireEvent.pointerDown(screen.getByRole("button", { name: "Delete" }))).toBe(false);
  });
});
