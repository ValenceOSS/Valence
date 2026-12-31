import { fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { OtpInput } from "@ValenceLabs/core/components/OtpInput/OtpInput";

describe("OtpInput", () => {
  it("says when the whole code is in", async () => {
    const onComplete = vi.fn();
    render(<OtpInput aria-label="Sign-in code" length={4} onComplete={onComplete} />);
    await userEvent.type(screen.getByRole("textbox", { name: "Sign-in code" }), "1234");
    expect(onComplete).toHaveBeenCalledWith("1234");
  });

  it("keeps letters out of a number code", async () => {
    const onValueChange = vi.fn();
    render(<OtpInput aria-label="Sign-in code" length={4} onValueChange={onValueChange} />);
    await userEvent.type(screen.getByRole("textbox", { name: "Sign-in code" }), "1a2");
    expect(onValueChange).toHaveBeenLastCalledWith("12");
  });
  it("takes letters as capitals, in groups, and grows a box at a time", async () => {
    const onComplete = vi.fn();
    const onFocus = vi.fn();
    const onBlur = vi.fn();
    render(
      <OtpInput
        aria-label="Invite code"
        kind="alphanumeric"
        grow={{ min: 4, max: 6 }}
        groupSize={2}
        onComplete={onComplete}
        onFocus={onFocus}
        onBlur={onBlur}
      />,
    );
    const field = screen.getByRole("textbox", { name: "Invite code" });
    expect(field).toHaveAttribute("autocapitalize", "characters");
    await userEvent.type(field, "ab-c9");
    expect(field).toHaveValue("ABC9");
    expect(onComplete).not.toHaveBeenCalled();
    await userEvent.type(field, "xy");
    expect(onComplete).toHaveBeenCalledWith("ABC9XY");
    fireEvent.blur(field);
    expect(onFocus).toHaveBeenCalled();
    expect(onBlur).toHaveBeenCalled();
  });

  it("hides a PIN and keeps the caret at its end", async () => {
    render(<OtpInput aria-label="PIN" length={4} mask defaultValue="12" />);
    const field = screen.getByLabelText("PIN");
    expect(field).toHaveAttribute("type", "password");
    expect(field).toHaveAttribute("autocomplete", "current-password");
    if (!(field instanceof HTMLInputElement)) throw new Error("not an input");
    await userEvent.click(field);
    field.setSelectionRange(0, 0);
    fireEvent.select(field);
    expect(field.selectionStart).toBe(2);
    fireEvent.select(field);
    expect(field.selectionStart).toBe(2);
  });
});
