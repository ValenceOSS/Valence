import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { PartyPasswordDialog } from "@ValenceScreens/components/PartyPasswordDialog/PartyPasswordDialog";

describe("PartyPasswordDialog", () => {
  it("joins with what was typed", async () => {
    const actor = userEvent.setup({ delay: null });
    const onJoin = vi.fn();

    render(<PartyPasswordDialog isOpen wasWrong={false} onJoin={onJoin} onClose={vi.fn()} />);
    await actor.type(screen.getByLabelText("Password"), "letmein");
    await actor.click(screen.getByRole("button", { name: "Join" }));

    expect(onJoin).toHaveBeenCalledWith("letmein");
  });

  it("will not send an empty answer", () => {
    render(<PartyPasswordDialog isOpen wasWrong={false} onJoin={vi.fn()} onClose={vi.fn()} />);

    expect(screen.getByRole("button", { name: "Join" })).toBeDisabled();
  });

  it("says plainly when the last answer was wrong", () => {
    render(<PartyPasswordDialog isOpen wasWrong onJoin={vi.fn()} onClose={vi.fn()} />);

    expect(screen.getByText("That’s not the password for this party.")).toBeInTheDocument();
  });
});
