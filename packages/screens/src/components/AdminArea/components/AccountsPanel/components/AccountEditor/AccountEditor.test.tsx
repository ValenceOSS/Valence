import { useState } from "react";
import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { renderInAnAddress } from "@ValenceScreens/testing/renderInAnAddress";
import { Button } from "@ValenceUI/Button";
import { Dialog } from "@ValenceUI/Dialog";
import { AccountEditor } from "./AccountEditor";
import type { Account } from "@ValenceContracts/schemas/Account";
import type { AccountEditorPage, AccountEditorProps } from "./AccountEditor.types";
import type { HouseholdProfilesProps } from "@ValenceScreens/components/HouseholdProfiles/HouseholdProfiles.types";
import type { DeviceListProps } from "@ValenceScreens/components/DeviceList/DeviceList.types";
import type { AccountStreamLimitsProps } from "@ValenceScreens/components/AdminArea/components/AccountsPanel/components/AccountEditor/components/AccountStreamLimits/AccountStreamLimits.types";
import type { AccountEditorHeadProps } from "@ValenceScreens/components/AdminArea/components/AccountsPanel/components/AccountEditor/components/AccountEditorHead/AccountEditorHead.types";
import type { KeptAccountFaceEditorProps } from "@ValenceScreens/components/AdminArea/components/AccountsPanel/components/AccountEditor/components/KeptAccountFaceEditor/KeptAccountFaceEditor.types";
import type { AccountProfilePageProps } from "@ValenceScreens/components/AdminArea/components/AccountsPanel/components/AccountEditor/components/AccountProfilePage/AccountProfilePage.types";
import type { AccountSecurityPageProps } from "@ValenceScreens/components/AdminArea/components/AccountsPanel/components/AccountEditor/components/AccountSecurityPage/AccountSecurityPage.types";
import type { AccountRolesPageProps } from "@ValenceScreens/components/AdminArea/components/AccountsPanel/components/AccountEditor/components/AccountRolesPage/AccountRolesPage.types";
import type { AccountLibrariesPageProps } from "@ValenceScreens/components/AdminArea/components/AccountsPanel/components/AccountEditor/components/AccountLibrariesPage/AccountLibrariesPage.types";

const granted = vi.hoisted(() => new Set<string>());

vi.mock("@ValenceClient/session/useWhatIMayDo", () => ({
  useWhatIMayDo: () => ({
    may: (permission: string) => granted.has(permission),
    mayAdminister: true,
    isDemo: false,
    isLoading: false,
  }),
}));

vi.mock("@ValenceLabs/core/functions/useMatchesMedia", () => ({ useMatchesMedia: () => true }));

vi.mock("@ValenceScreens/components/HouseholdProfiles/HouseholdProfiles", () => ({
  HouseholdProfiles: ({ accountId }: HouseholdProfilesProps) => (
    <p>{`The profiles of ${accountId ?? "nobody"}`}</p>
  ),
}));

vi.mock("@ValenceScreens/components/DeviceList/DeviceList", () => ({
  DeviceList: ({ accountId }: DeviceListProps) => (
    <p>{`The devices of ${accountId ?? "nobody"}`}</p>
  ),
}));

vi.mock(
  "@ValenceScreens/components/AdminArea/components/AccountsPanel/components/AccountEditor/components/AccountStreamLimits/AccountStreamLimits",
  () => ({
    AccountStreamLimits: ({ accountId }: AccountStreamLimitsProps) => (
      <p>{`The stream limits of ${accountId}`}</p>
    ),
  }),
);

vi.mock(
  "@ValenceScreens/components/AdminArea/components/AccountsPanel/components/AccountEditor/components/AccountEditorHead/AccountEditorHead",
  () => ({
    AccountEditorHead: ({ account, onChangeFace }: AccountEditorHeadProps) => (
      <div>
        <p>{`Whose account: ${account.name}`}</p>
        {onChangeFace === null ? null : <Button onClick={onChangeFace}>Change the face</Button>}
      </div>
    ),
  }),
);

vi.mock(
  "@ValenceScreens/components/AdminArea/components/AccountsPanel/components/AccountEditor/components/KeptAccountFaceEditor/KeptAccountFaceEditor",
  () => ({
    KeptAccountFaceEditor: ({ isOpen, onClose, onKept }: KeptAccountFaceEditorProps) => (
      <Dialog label="Face editor" isOpen={isOpen} onClose={onClose}>
        <p>The face editor</p>
        <Button onClick={onKept}>Keep the face</Button>
        <Button onClick={onClose}>Put the face editor away</Button>
      </Dialog>
    ),
  }),
);

vi.mock(
  "@ValenceScreens/components/AdminArea/components/AccountsPanel/components/AccountEditor/components/AccountProfilePage/AccountProfilePage",
  () => ({
    AccountProfilePage: ({ account, onKept }: AccountProfilePageProps) => (
      <div>
        <p>{`The profile page of ${account.name}`}</p>
        <Button onClick={onKept}>Keep a change to the profile</Button>
      </div>
    ),
  }),
);

vi.mock(
  "@ValenceScreens/components/AdminArea/components/AccountsPanel/components/AccountEditor/components/AccountSecurityPage/AccountSecurityPage",
  () => ({
    AccountSecurityPage: ({ account, mayManage }: AccountSecurityPageProps) => (
      <p>{`The security of ${account.name}${mayManage ? ", to manage" : ", to look at"}`}</p>
    ),
  }),
);

vi.mock(
  "@ValenceScreens/components/AdminArea/components/AccountsPanel/components/AccountEditor/components/AccountRolesPage/AccountRolesPage",
  () => ({
    AccountRolesPage: ({ name }: AccountRolesPageProps) => <p>{`The roles of ${name}`}</p>,
  }),
);

vi.mock(
  "@ValenceScreens/components/AdminArea/components/AccountsPanel/components/AccountEditor/components/AccountLibrariesPage/AccountLibrariesPage",
  () => ({
    AccountLibrariesPage: ({ name }: AccountLibrariesPageProps) => (
      <p>{`The libraries of ${name}`}</p>
    ),
  }),
);

/**
 * An account an administrator might open.
 *
 * @param overrides - What differs from the usual one.
 * @returns The account.
 */
const anAccount = (overrides: Partial<Account> = {}): Account => ({
  id: "usr_1",
  name: "Dan",
  username: "dan",
  discordId: null,
  email: "dan@valence.local",
  canSignIn: true,
  lastSignedInAt: null,
  setup: { state: "none", expiresAt: null },
  createdAt: "2026-03-15T12:00:00.000Z",
  isBanned: false,
  banReason: null,
  position: 100,
  isAdministrator: false,
  face: null,
  roles: ["Member"],
  ...overrides,
});

const DAN = anAccount();

/**
 * Draws the editor on a page of an account.
 *
 * @param props - What differs from an editor open on Dan's profile.
 * @returns What the editor was told.
 */
const draw = (props: Partial<AccountEditorProps> = {}) => {
  const told = {
    onPage: vi.fn<(page: AccountEditorPage) => void>(),
    onClose: vi.fn<() => void>(),
    onHeld: vi.fn<AccountEditorProps["onHeld"]>(),
    onChanged: vi.fn<() => Promise<void>>().mockResolvedValue(undefined),
    onBan: vi.fn<(account: Account) => void>(),
    onLetBackIn: vi.fn<(account: Account) => void>(),
  };

  renderInAnAddress(
    <AccountEditor
      account={DAN}
      page="profile"
      now={0}
      held={null}
      canEmailSetupLinks={false}
      isOutOfReach={false}
      roles={[]}
      {...told}
      {...props}
    />,
  );

  return told;
};

/**
 * The editor with the page it shows kept, as the accounts panel keeps it.
 *
 * @param opensOn - The page it opens on.
 */
const Kept = ({ opensOn }: { opensOn: AccountEditorPage }) => {
  const [page, setPage] = useState<AccountEditorPage>(opensOn);

  return (
    <AccountEditor
      account={DAN}
      page={page}
      onPage={setPage}
      onClose={() => undefined}
      now={0}
      held={null}
      onHeld={() => undefined}
      canEmailSetupLinks={false}
      isOutOfReach={false}
      roles={[]}
      onChanged={() => Promise.resolve()}
      onBan={() => undefined}
      onLetBackIn={() => undefined}
    />
  );
};

/**
 * The list of pages down the side of the editor.
 *
 * @returns The list.
 */
const theList = () => screen.getByRole("navigation", { name: "What to change" });

beforeEach(() => {
  granted.clear();
  granted.add("account.manage");
  granted.add("account.roles");
});

describe("AccountEditor", () => {
  it("is shut while no account is open", () => {
    draw({ account: null });

    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("is named for the account it edits, and says whose it is", () => {
    draw();

    expect(screen.getByRole("dialog", { name: "Edit Dan" })).toBeInTheDocument();
    expect(screen.getByText("Whose account: Dan")).toBeInTheDocument();
  });

  it("lists every page in its groups for an administrator who may do everything", () => {
    draw();

    for (const page of [
      "Profile",
      "Profiles",
      "Security",
      "Devices",
      "Libraries",
      "Roles",
      "Streaming",
    ]) {
      expect(within(theList()).getByRole("button", { name: page })).toBeInTheDocument();
    }

    expect(within(theList()).getByText("Sign-in and devices")).toBeInTheDocument();
    expect(within(theList()).getByText("Access")).toBeInTheDocument();
  });

  it("leaves out the devices and the roles for an administrator who may not reach them", () => {
    granted.clear();

    draw();

    expect(within(theList()).queryByRole("button", { name: "Devices" })).not.toBeInTheDocument();
    expect(within(theList()).queryByRole("button", { name: "Roles" })).not.toBeInTheDocument();
    expect(within(theList()).getByRole("button", { name: "Security" })).toBeInTheDocument();
  });

  it.each([
    [
      "profile",
      "Profile",
      "Their name, picture and the details they sign in with",
      "The profile page of Dan",
    ],
    ["profiles", "Profiles", "Everyone who watches on their account", "The profiles of usr_1"],
    [
      "signIn",
      "Security",
      "Their setup link, password and sessions",
      "The security of Dan, to manage",
    ],
    ["devices", "Devices", "Devices signed in to their account", "The devices of usr_1"],
    [
      "streaming",
      "Streaming",
      "How fast and how many streams they may play",
      "The stream limits of usr_1",
    ],
    ["roles", "Roles", "What they’re allowed to do on this server", "The roles of Dan"],
    [
      "libraries",
      "Libraries",
      "Which libraries they can see, and up to what age rating",
      "The libraries of Dan",
    ],
  ] as const)(
    "heads the %s page with its name and what it holds, and draws it",
    (page, title, detail, says) => {
      draw({ page });

      expect(screen.getByRole("heading", { name: title, level: 2 })).toBeInTheDocument();
      expect(screen.getByText(detail)).toBeInTheDocument();
      expect(screen.getByText(says)).toBeInTheDocument();
      expect(within(theList()).getByRole("button", { name: title })).toHaveAttribute(
        "aria-current",
        "page",
      );
    },
  );

  it("shows the profile where the page asked for is one the administrator may not reach", () => {
    granted.delete("account.roles");

    draw({ page: "roles" });

    expect(screen.getByRole("heading", { name: "Profile", level: 2 })).toBeInTheDocument();
    expect(screen.getByText("The profile page of Dan")).toBeInTheDocument();
    expect(screen.queryByText("The roles of Dan")).not.toBeInTheDocument();
  });

  it("lets an administrator who may not manage accounts look at their security without managing it", () => {
    granted.delete("account.manage");

    draw({ page: "signIn" });

    expect(screen.getByText("The security of Dan, to look at")).toBeInTheDocument();
  });

  it("moves to a page when its row is chosen", async () => {
    const user = userEvent.setup();
    const told = draw();

    await user.click(within(theList()).getByRole("button", { name: "Security" }));

    expect(told.onPage).toHaveBeenCalledWith("signIn");
  });

  it("shows the page chosen from the list", async () => {
    const user = userEvent.setup();

    renderInAnAddress(<Kept opensOn="profile" />);

    await user.click(within(theList()).getByRole("button", { name: "Libraries" }));

    expect(await screen.findByText("The libraries of Dan")).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Libraries", level: 2 })).toBeInTheDocument();
  });

  it("offers to ban an account that is not banned, and asks about it when chosen", async () => {
    const user = userEvent.setup();
    const told = draw();

    expect(within(theList()).queryByRole("button", { name: "Unban" })).not.toBeInTheDocument();

    await user.click(within(theList()).getByRole("button", { name: "Ban" }));

    expect(told.onBan).toHaveBeenCalledWith(DAN);
    expect(told.onPage).not.toHaveBeenCalled();
  });

  it("offers to let a banned account back in, and lets it in when chosen", async () => {
    const user = userEvent.setup();
    const banned = anAccount({ isBanned: true, banReason: "Sharing the password around" });
    const told = draw({ account: banned });

    expect(within(theList()).queryByRole("button", { name: "Ban" })).not.toBeInTheDocument();

    await user.click(within(theList()).getByRole("button", { name: "Unban" }));

    expect(told.onLetBackIn).toHaveBeenCalledWith(banned);
    expect(told.onBan).not.toHaveBeenCalled();
    expect(told.onPage).not.toHaveBeenCalled();
  });

  it("offers neither banning nor letting back in to an administrator who may not manage accounts", () => {
    granted.delete("account.manage");

    draw();

    expect(within(theList()).queryByRole("button", { name: "Ban" })).not.toBeInTheDocument();
    expect(within(theList()).queryByRole("button", { name: "Unban" })).not.toBeInTheDocument();
  });

  it.each([false, true])("offers neither on an account out of reach, banned: %s", (isBanned) => {
    draw({ account: anAccount({ isBanned }), isOutOfReach: true });

    expect(within(theList()).queryByRole("button", { name: "Ban" })).not.toBeInTheDocument();
    expect(within(theList()).queryByRole("button", { name: "Unban" })).not.toBeInTheDocument();
  });

  it("offers no button to save, since every change is kept the moment it is made", () => {
    draw();

    expect(screen.queryByRole("button", { name: "Save" })).not.toBeInTheDocument();
  });

  it("reads the account again once its profile keeps a change", async () => {
    const user = userEvent.setup();
    const told = draw();

    await user.click(screen.getByRole("button", { name: "Keep a change to the profile" }));

    expect(told.onChanged).toHaveBeenCalledOnce();
  });

  it("opens the face editor from the head, and reads the account again once a face is kept", async () => {
    const user = userEvent.setup();
    const told = draw();

    expect(screen.queryByText("The face editor")).not.toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Change the face" }));
    await user.click(await screen.findByRole("button", { name: "Keep the face" }));

    expect(told.onChanged).toHaveBeenCalledOnce();
  });

  it("puts the face editor away when it is done with", async () => {
    const user = userEvent.setup();

    draw();

    await user.click(screen.getByRole("button", { name: "Change the face" }));
    await user.click(await screen.findByRole("button", { name: "Put the face editor away" }));

    await waitFor(() => {
      expect(screen.queryByText("The face editor")).not.toBeInTheDocument();
    });
  });

  it("opens on the next account without the face editor left open from the last", async () => {
    const user = userEvent.setup();
    const { rerender } = renderInAnAddress(
      <AccountEditor
        account={DAN}
        page="profile"
        now={0}
        held={null}
        canEmailSetupLinks={false}
        isOutOfReach={false}
        roles={[]}
        onPage={vi.fn()}
        onClose={vi.fn()}
        onHeld={vi.fn()}
        onChanged={vi.fn<() => Promise<void>>().mockResolvedValue(undefined)}
        onBan={vi.fn()}
        onLetBackIn={vi.fn()}
      />,
    );

    await user.click(screen.getByRole("button", { name: "Change the face" }));

    expect(await screen.findByText("The face editor")).toBeInTheDocument();

    rerender(
      <AccountEditor
        account={{ ...DAN, id: "usr_2", name: "Kit" }}
        page="profile"
        now={0}
        held={null}
        canEmailSetupLinks={false}
        isOutOfReach={false}
        roles={[]}
        onPage={vi.fn()}
        onClose={vi.fn()}
        onHeld={vi.fn()}
        onChanged={vi.fn<() => Promise<void>>().mockResolvedValue(undefined)}
        onBan={vi.fn()}
        onLetBackIn={vi.fn()}
      />,
    );

    await waitFor(() => {
      expect(screen.queryByText("The face editor")).not.toBeInTheDocument();
    });
  });

  it("offers no way to change the face to an administrator who may not manage accounts", () => {
    granted.delete("account.manage");

    draw();

    expect(screen.queryByRole("button", { name: "Change the face" })).not.toBeInTheDocument();
  });

  it("closes when the close button is pressed", async () => {
    const user = userEvent.setup();
    const told = draw();

    await user.click(screen.getByRole("button", { name: "Close" }));

    expect(told.onClose).toHaveBeenCalled();
  });

  it("sets a display name so devtools can identify it", () => {
    expect(AccountEditor.displayName).toBe("AccountEditor");
  });
});
