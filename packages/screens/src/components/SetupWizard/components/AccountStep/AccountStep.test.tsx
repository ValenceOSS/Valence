import { useState } from "react";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { CacheScope } from "@ValenceClient/testing/CacheScope";
import { AccountStep } from "@ValenceScreens/components/SetupWizard/components/AccountStep/AccountStep";
import type { AccountDraft } from "@ValenceScreens/components/SetupWizard/SetupWizard.types";

const EMPTY: AccountDraft = { name: "", username: "", email: "", password: "", again: "" };

const Held = ({
  start = EMPTY,
  onBack = vi.fn(),
  onContinue = vi.fn(),
}: {
  start?: AccountDraft;
  onBack?: () => void;
  onContinue?: () => void;
}) => {
  const [draft, setDraft] = useState(start);

  return <AccountStep draft={draft} onChange={setDraft} onBack={onBack} onContinue={onContinue} />;
};

const renderStep = (props: Parameters<typeof Held>[0] = {}) =>
  render(<Held {...props} />, { wrapper: CacheScope });

describe("AccountStep", () => {
  it("will not go on with an incomplete account, and says what is missing", async () => {
    const onContinue = vi.fn();

    renderStep({ onContinue });

    await userEvent.click(screen.getByRole("button", { name: "Continue" }));

    expect(onContinue).not.toHaveBeenCalled();
    expect(screen.getByText("Enter a name for the administrator account.")).toBeInTheDocument();
    expect(screen.getByText("Choose a username to sign in with.")).toBeInTheDocument();
    expect(screen.getByText("Use at least 10 characters.")).toBeInTheDocument();
  });

  it("says the second password differs once it is as long as the first", async () => {
    renderStep({
      start: { ...EMPTY, password: "a-long-enough-password" },
    });

    const again = screen.getByLabelText("Confirm password");

    await userEvent.type(again, "a-long", { delay: null });

    expect(screen.queryByText("The passwords don’t match.")).toBeNull();

    await userEvent.type(again, "-enough-passwore", { delay: null });

    expect(screen.getByText("The passwords don’t match.")).toBeInTheDocument();
  });
});
