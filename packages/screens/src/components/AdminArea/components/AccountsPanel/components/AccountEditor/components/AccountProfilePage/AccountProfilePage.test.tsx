import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { editAccount, setAccountAvatar } from "@ValenceClient/admin/fetchAccounts";
import { colourName } from "@ValenceClient/profiles/colourName";
import { PLUS_JAKARTA_SANS_AS_STORED } from "@ValenceContracts/schemas/LetterFont";
import { NAME_MAX } from "@ValenceContracts/schemas/ViewerProfile";
import type { Account } from "@ValenceContracts/schemas/Account";
import { AccountProfilePage } from "@ValenceScreens/components/AdminArea/components/AccountsPanel/components/AccountEditor/components/AccountProfilePage/AccountProfilePage";
import { letItSettle } from "@ValenceScreens/testing/letItSettle";

const notify = vi.hoisted(() => ({ failed: vi.fn(), worked: vi.fn() }));

vi.mock("@ValenceUI/notify", () => ({ notify }));
vi.mock("@ValenceClient/admin/fetchAccounts", () => ({
  editAccount: vi.fn(),
  setAccountAvatar: vi.fn(),
}));
vi.mock("@ValenceClient/admin/isUsernameAvailable", () => ({
  isUsernameAvailable: () => Promise.resolve(true),
}));

const RED = "#e8503a";

const GREEN = "#3ac47d";

const PURPLE = "#8b5ce8";

const DISCORD_ID = "123456789012345678";

const HOUSEHOLD = {
  name: "Dan",
  colour: RED,
  avatar: { kind: "initial", font: PLUS_JAKARTA_SANS_AS_STORED },
  updatedAt: "2026-08-01T00:00:00.000Z",
} as const;

const account = (changes: Partial<Account> = {}): Account => ({
  id: "usr-1",
  name: "Dan",
  username: "dan",
  email: "dan@valence.local",
  discordId: null,
  canSignIn: true,
  lastSignedInAt: null,
  setup: { state: "none", expiresAt: null },
  createdAt: "2026-08-01T00:00:00.000Z",
  isBanned: false,
  banReason: null,
  position: null,
  isAdministrator: false,
  face: HOUSEHOLD,
  profile: null,
  roles: [],
  ...changes,
});

/**
 * Draws the page for an account, with what it tells its caller standing in.
 *
 * @param shown - The account.
 * @param onChangeFace - Told to change its face, or nothing where it may not be changed.
 * @returns What it tells its caller.
 */
const draw = (shown: Account = account(), onChangeFace: (() => void) | null = vi.fn()) => {
  const onKept = vi.fn();

  render(
    <AccountProfilePage
      account={shown}
      isSendingFace={false}
      onChangeFace={onChangeFace}
      onKept={onKept}
    />,
  );

  return { onKept };
};

beforeEach(() => {
  notify.failed.mockReset();
  vi.mocked(editAccount).mockReset().mockResolvedValue(null);
  vi.mocked(setAccountAvatar).mockReset().mockResolvedValue(null);
});

describe("AccountProfilePage", () => {
  it("keeps a new name when Enter is pressed, and not with each letter typed", async () => {
    const user = userEvent.setup();
    const { onKept } = draw();
    const field = screen.getByRole("textbox", { name: "Name" });

    await user.clear(field);
    await user.type(field, "Marques");

    expect(editAccount).not.toHaveBeenCalled();

    await user.keyboard("{Enter}");

    expect(editAccount).toHaveBeenCalledTimes(1);
    expect(editAccount).toHaveBeenCalledWith("usr-1", { name: "Marques" });
    await waitFor(() => {
      expect(onKept).toHaveBeenCalledTimes(1);
    });
    expect(field).toHaveValue("Marques");
  });

  it("refuses an empty name, and says a name is needed", async () => {
    const user = userEvent.setup();

    draw();

    const field = screen.getByRole("textbox", { name: "Name" });

    await user.clear(field);
    await user.tab();

    expect(editAccount).not.toHaveBeenCalled();
    expect(screen.getByText("Enter a name.")).toBeInTheDocument();
  });

  it("cuts a name short at the longest a name may be", async () => {
    const user = userEvent.setup();

    draw();

    const field = screen.getByRole("textbox", { name: "Name" });

    await user.clear(field);
    await user.type(field, "x".repeat(NAME_MAX + 6));

    expect(field).toHaveValue("x".repeat(NAME_MAX));
  });

  it("keeps a new username when Enter is pressed", async () => {
    const user = userEvent.setup();

    draw();

    const field = screen.getByRole("textbox", { name: "Username" });

    await user.clear(field);
    await user.type(field, "marques");
    await user.keyboard("{Enter}");

    expect(editAccount).toHaveBeenCalledWith("usr-1", { username: "marques" });
  });

  it("refuses an empty username, and says a username is needed", async () => {
    const user = userEvent.setup();

    draw();

    await user.clear(screen.getByRole("textbox", { name: "Username" }));
    await user.tab();

    expect(editAccount).not.toHaveBeenCalled();
    expect(screen.getByText("Enter a username.")).toBeInTheDocument();
  });

  it("asks for no username on an account that never had one", async () => {
    draw(account({ username: null }));
    await letItSettle();

    expect(screen.queryByText("Enter a username.")).not.toBeInTheDocument();
  });

  it("keeps a new address when its field is left", async () => {
    const user = userEvent.setup();

    draw();

    const field = screen.getByRole("textbox", { name: "Email" });

    await user.clear(field);
    await user.type(field, "marques@valence.local");
    await user.tab();

    expect(editAccount).toHaveBeenCalledWith("usr-1", { email: "marques@valence.local" });
  });

  it("takes the address away when its field is emptied", async () => {
    const user = userEvent.setup();

    draw();

    await user.clear(screen.getByRole("textbox", { name: "Email" }));
    await user.tab();

    expect(editAccount).toHaveBeenCalledWith("usr-1", { email: null });
  });

  it("keeps a Discord ID of digits", async () => {
    const user = userEvent.setup();

    draw();

    await user.type(screen.getByRole("textbox", { name: "Discord ID (optional)" }), DISCORD_ID);
    await user.keyboard("{Enter}");

    expect(editAccount).toHaveBeenCalledWith("usr-1", { discordId: DISCORD_ID });
  });

  it("refuses a Discord ID that is not one, and says what one is", async () => {
    const user = userEvent.setup();

    draw();

    await user.type(screen.getByRole("textbox", { name: "Discord ID (optional)" }), "dan#1234");
    await user.tab();

    expect(editAccount).not.toHaveBeenCalled();
    expect(screen.getByText(/A Discord ID is 17 to 20 digits/)).toBeInTheDocument();
  });

  it("takes the Discord ID away when its field is emptied", async () => {
    const user = userEvent.setup();

    draw(account({ discordId: DISCORD_ID }));

    await user.clear(screen.getByRole("textbox", { name: "Discord ID (optional)" }));
    await user.tab();

    expect(editAccount).toHaveBeenCalledWith("usr-1", { discordId: null });
  });

  it("shows a colour the moment it is chosen", async () => {
    const user = userEvent.setup();

    draw();

    expect(screen.getByRole("radio", { name: colourName(RED) })).toBeChecked();

    await user.click(screen.getByRole("radio", { name: colourName(GREEN) }));

    expect(screen.getByRole("radio", { name: colourName(GREEN) })).toBeChecked();
    expect(screen.getByRole("radio", { name: colourName(RED) })).not.toHaveAttribute(
      "aria-pressed",
    );
  });

  it("keeps a colour once it has settled, and only the last of several chosen quickly", async () => {
    draw();
    await letItSettle();
    vi.useFakeTimers();

    try {
      fireEvent.click(screen.getByRole("radio", { name: colourName(GREEN) }));
      fireEvent.click(screen.getByRole("radio", { name: colourName(PURPLE) }));

      act(() => {
        vi.advanceTimersByTime(499);
      });

      expect(setAccountAvatar).not.toHaveBeenCalled();

      act(() => {
        vi.advanceTimersByTime(1);
      });

      expect(setAccountAvatar).toHaveBeenCalledTimes(1);
      expect(setAccountAvatar).toHaveBeenCalledWith("usr-1", { colour: PURPLE });
      expect(editAccount).not.toHaveBeenCalled();

      await act(async () => {
        vi.runOnlyPendingTimers();
        await Promise.resolve();
      });
    } finally {
      vi.useRealTimers();
    }
  });

  it("goes on showing a colour kept until the account is read again", async () => {
    draw();
    vi.useFakeTimers();

    try {
      fireEvent.click(screen.getByRole("radio", { name: colourName(GREEN) }));

      await act(async () => {
        vi.advanceTimersByTime(500);
        await Promise.resolve();
      });

      expect(setAccountAvatar).toHaveBeenCalledWith("usr-1", { colour: GREEN });
      expect(screen.getByRole("radio", { name: colourName(GREEN) })).toBeChecked();
    } finally {
      vi.useRealTimers();
    }
  });

  it("is told once a colour was kept", async () => {
    const user = userEvent.setup();
    const { onKept } = draw();

    await user.click(screen.getByRole("radio", { name: colourName(GREEN) }));

    await waitFor(() => {
      expect(onKept).toHaveBeenCalledTimes(1);
    });
    expect(notify.failed).not.toHaveBeenCalled();
  });

  it("says why where a colour could not be kept", async () => {
    vi.mocked(setAccountAvatar).mockResolvedValue({ message: "Couldn’t reach the server." });

    const user = userEvent.setup();
    const { onKept } = draw();

    await user.click(screen.getByRole("radio", { name: colourName(GREEN) }));

    await waitFor(() => {
      expect(notify.failed).toHaveBeenCalledWith("Couldn’t reach the server.");
    });
    expect(onKept).not.toHaveBeenCalled();
  });

  it("asks for the picture to be changed when the face is pressed", async () => {
    const user = userEvent.setup();
    const onChangeFace = vi.fn();

    draw(account(), onChangeFace);

    await user.click(screen.getByRole("button", { name: "Change picture" }));

    expect(onChangeFace).toHaveBeenCalledTimes(1);
  });

  it("offers neither the picture nor a colour where the face may not be changed", () => {
    draw(account(), null);

    expect(screen.queryByRole("button", { name: "Change picture" })).not.toBeInTheDocument();
    expect(screen.queryByRole("radio", { name: colourName(GREEN) })).not.toBeInTheDocument();
  });
});
