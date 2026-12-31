import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import type { Account } from "@ValenceContracts/schemas/Account";
import { AccountEditorHead } from "@ValenceScreens/components/AdminArea/components/AccountsPanel/components/AccountEditor/components/AccountEditorHead/AccountEditorHead";

const NOW = Date.UTC(2026, 9, 2);

/**
 * An account an administrator might open, with whatever differs for the test.
 *
 * @param changes - What differs.
 * @returns The account.
 */
const anAccount = (changes: Partial<Account> = {}): Account => ({
  id: "account-1",
  name: "Ada",
  username: null,
  email: null,
  discordId: null,
  createdAt: "2026-03-15T12:00:00.000Z",
  isBanned: false,
  banReason: null,
  position: null,
  isAdministrator: false,
  face: null,
  roles: [],
  canSignIn: true,
  lastSignedInAt: null,
  setup: { state: "none", expiresAt: null },
  ...changes,
});

describe("AccountEditorHead", () => {
  it("marks an account that administers the server", () => {
    render(
      <AccountEditorHead
        account={anAccount({ isAdministrator: true })}
        now={NOW}
        isSendingFace={false}
        onChangeFace={null}
      />,
    );

    expect(screen.getByText("Admin")).toBeInTheDocument();
  });

  it("changes the face when it is pressed, where it may be changed", async () => {
    const onChangeFace = vi.fn<() => void>();

    render(
      <AccountEditorHead
        account={anAccount()}
        now={NOW}
        isSendingFace={false}
        onChangeFace={onChangeFace}
      />,
    );

    await userEvent.setup().click(screen.getByRole("button", { name: "Change picture" }));

    expect(onChangeFace).toHaveBeenCalledOnce();
  });

  it("offers no way to change the face where it may not be changed", () => {
    render(
      <AccountEditorHead
        account={anAccount()}
        now={NOW}
        isSendingFace={false}
        onChangeFace={null}
      />,
    );

    expect(screen.queryByRole("button", { name: "Change picture" })).not.toBeInTheDocument();
    expect(screen.getByText("A")).toBeInTheDocument();
  });
});
