import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { PasswordResetAsk } from "@ValenceContracts/schemas/PasswordResetRequest";
import { ForgotPassword } from "@ValenceScreens/components/ForgotPassword/ForgotPassword";

const askForPasswordReset =
  vi.fn<(ask: PasswordResetAsk, redirectTo: string) => Promise<boolean>>();

vi.mock("@ValenceClient/session/askForPasswordReset", () => ({
  askForPasswordReset: (ask: PasswordResetAsk, redirectTo: string) =>
    askForPasswordReset(ask, redirectTo),
}));

beforeEach(() => {
  askForPasswordReset.mockReset().mockResolvedValue(true);
});

describe("ForgotPassword", () => {
  it("asks for a link by username, back to the reset page, and says to check for it", async () => {
    render(<ForgotPassword />);

    await userEvent.click(screen.getByRole("button", { name: "Forgot your password?" }));
    await userEvent.type(screen.getByLabelText("Username or email"), " ada ", { delay: null });
    await userEvent.click(screen.getByRole("button", { name: "Send reset link" }));

    expect(await screen.findByRole("heading", { name: "Check your email" })).toBeInTheDocument();
    expect(screen.getByRole("status")).toHaveTextContent(
      /a link to set a new password is on its way/,
    );
    expect(askForPasswordReset).toHaveBeenCalledWith(
      { identifier: "ada" },
      `${window.location.origin}/reset-password`,
    );
  });

  it("starts from the address already typed", async () => {
    render(<ForgotPassword initialIdentifier="ada@example.com" />);

    await userEvent.click(screen.getByRole("button", { name: "Forgot your password?" }));

    expect(screen.getByLabelText("Username or email")).toHaveValue("ada@example.com");
  });

  it("asks with Enter, as any form does", async () => {
    render(<ForgotPassword />);

    await userEvent.click(screen.getByRole("button", { name: "Forgot your password?" }));
    await userEvent.type(screen.getByLabelText("Username or email"), "ada{Enter}", { delay: null });

    expect(askForPasswordReset).toHaveBeenCalledWith(
      { identifier: "ada" },
      `${window.location.origin}/reset-password`,
    );
  });

  it("asks for a username or email before asking the server", async () => {
    render(<ForgotPassword />);

    await userEvent.click(screen.getByRole("button", { name: "Forgot your password?" }));
    await userEvent.click(screen.getByRole("button", { name: "Send reset link" }));

    expect(await screen.findByText("Enter your username or email address.")).toBeInTheDocument();
    expect(askForPasswordReset).not.toHaveBeenCalled();
  });

  it("starts again from the form once closed", async () => {
    render(<ForgotPassword initialIdentifier="ada" />);

    await userEvent.click(screen.getByRole("button", { name: "Forgot your password?" }));
    await userEvent.click(screen.getByRole("button", { name: "Send reset link" }));
    await userEvent.click(await screen.findByRole("button", { name: "Done" }));
    await userEvent.click(screen.getByRole("button", { name: "Forgot your password?" }));

    expect(screen.getByLabelText("Username or email")).toHaveValue("ada");
  });

  it("says when the server could not be asked", async () => {
    askForPasswordReset.mockResolvedValue(false);
    render(<ForgotPassword initialIdentifier="ada" />);

    await userEvent.click(screen.getByRole("button", { name: "Forgot your password?" }));
    await userEvent.click(screen.getByRole("button", { name: "Send reset link" }));

    expect(await screen.findByText("Something went wrong. Try again.")).toBeInTheDocument();
  });

  it("says to ask the server admin where the server cannot email a reset link", () => {
    render(<ForgotPassword canReset={false} />);

    expect(
      screen.getByText("Forgot your password? Ask your server admin for a new one."),
    ).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Forgot your password?" })).toBeNull();
  });
});
