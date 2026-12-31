import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { DialogFooter } from "@ValenceUI/DialogFooter";

describe("DialogFooter", () => {
  it("says Cancel for the way out when there is an answer to cancel", () => {
    render(
      <DialogFooter
        dismiss={{ onChoose: vi.fn() }}
        confirm={{ label: "Save", onChoose: vi.fn() }}
      />,
    );

    expect(screen.getByRole("button", { name: "Cancel" })).toBeInTheDocument();
  });

  it("says Close for the way out when the dialog is only something to read", () => {
    render(<DialogFooter dismiss={{ onChoose: vi.fn() }} />);

    expect(screen.getByRole("button", { name: "Close" })).toBeInTheDocument();
  });

  it("tells the dialog which button was chosen", async () => {
    const onDismiss = vi.fn();
    const onConfirm = vi.fn();

    render(
      <DialogFooter
        dismiss={{ onChoose: onDismiss }}
        confirm={{ label: "Save", onChoose: onConfirm }}
      />,
    );

    await userEvent.click(screen.getByRole("button", { name: "Save" }));
    await userEvent.click(screen.getByRole("button", { name: "Cancel" }));

    expect(onConfirm).toHaveBeenCalledOnce();
    expect(onDismiss).toHaveBeenCalledOnce();
  });

  it("paints an answer that destroys something red", () => {
    render(<DialogFooter confirm={{ label: "Delete", onChoose: vi.fn(), isDestructive: true }} />);

    expect(screen.getByRole("button", { name: "Delete" })).toHaveClass("bg-danger");
  });

  it("disables and busies the buttons it was told to", () => {
    render(
      <DialogFooter
        dismiss={{ onChoose: vi.fn(), isDisabled: true }}
        confirm={{ label: "Save", onChoose: vi.fn(), isLoading: true, isDisabled: true }}
      />,
    );

    expect(screen.getByRole("button", { name: "Cancel" })).toBeDisabled();
    expect(screen.getByRole("button", { name: /Save/ })).toBeDisabled();
  });

  it("says why the last attempt was refused, as an alert", () => {
    render(
      <DialogFooter note="That name is taken." confirm={{ label: "Save", onChoose: vi.fn() }} />,
    );

    expect(screen.getByRole("alert")).toHaveTextContent("That name is taken.");
  });
});
