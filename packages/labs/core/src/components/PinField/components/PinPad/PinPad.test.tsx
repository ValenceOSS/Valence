import { fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { PinPad } from "@ValenceLabs/core/components/PinField/components/PinPad/PinPad";

describe("PinPad", () => {
  it("takes the last digit away", async () => {
    const onDelete = vi.fn();
    const user = userEvent.setup({ delay: null });

    render(<PinPad deleteLabel="Delete" onDigit={vi.fn()} onDelete={onDelete} disabled={false} />);

    await user.click(screen.getByRole("button", { name: "Delete" }));

    expect(onDelete).toHaveBeenCalledTimes(1);
  });

  it("leaves the focus where it was when a key is pressed", () => {
    render(<PinPad deleteLabel="Delete" onDigit={vi.fn()} onDelete={vi.fn()} disabled={false} />);

    expect(fireEvent.pointerDown(screen.getByRole("button", { name: "3" }))).toBe(false);
    expect(fireEvent.pointerDown(screen.getByRole("button", { name: "Delete" }))).toBe(false);
  });
});
