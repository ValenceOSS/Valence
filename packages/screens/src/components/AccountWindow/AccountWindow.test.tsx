import { useState } from "react";
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { Home as HomeIcon, LogOut as LogOutIcon } from "@keyline-icons/react";
import type { SidebarGroupData } from "@ValenceLabs/core/components/Sidebar/Sidebar.types";
import type { AccountWindowAction } from "@ValenceScreens/components/AccountWindow/AccountWindow.types";
import { AccountWindow } from "@ValenceScreens/components/AccountWindow/AccountWindow";

const hasRoomForTwo = vi.hoisted(() => vi.fn<(query: string) => boolean>());

vi.mock("@ValenceLabs/core/functions/useMatchesMedia", () => ({ useMatchesMedia: hasRoomForTwo }));

const GROUPS: readonly SidebarGroupData[] = [
  {
    id: "preferences",
    label: "Preferences",
    items: [
      { value: "profile", label: "Profile", icon: HomeIcon },
      { value: "appearance", label: "Appearance", icon: HomeIcon },
    ],
  },
  {
    id: "watching",
    label: "Watching and sharing",
    items: [{ value: "history", label: "History", icon: HomeIcon }],
  },
];

const DETAIL = "Your name, picture and colour";

const told = {
  onShow: vi.fn<(page: string) => void>(),
  onClose: vi.fn<() => void>(),
  onSignOut: vi.fn<() => void>(),
};

const SIGN_OUT: readonly AccountWindowAction[] = [
  {
    id: "sign-out",
    label: "Sign out",
    icon: LogOutIcon,
    isDestructive: true,
    onChoose: () => {
      told.onSignOut();
    },
  },
];

type KeptProps = {
  isOpen?: boolean;
  opensOn?: string;
  startsOnTheList?: boolean;
  fills?: boolean;
  actions?: readonly AccountWindowAction[];
};

/**
 * The window with the page it shows kept, as whatever opens it keeps it.
 */
const Kept = ({
  isOpen = true,
  opensOn = "profile",
  startsOnTheList = false,
  fills = false,
  actions = SIGN_OUT,
}: KeptProps) => {
  const [showing, setShowing] = useState(opensOn);
  const title =
    GROUPS.flatMap((group) => group.items).find((page) => page.value === showing)?.label ?? "";

  return (
    <AccountWindow
      label="Your account"
      isOpen={isOpen}
      onClose={told.onClose}
      colour="#8b5ce8"
      lead={<p>Ada’s account</p>}
      groups={GROUPS}
      actions={actions}
      showing={showing}
      startsOnTheList={startsOnTheList}
      onShow={(page) => {
        told.onShow(page);
        setShowing(page);
      }}
      footer={<p>Version 1.0</p>}
      title={title}
      fills={fills}
      detail={showing === "profile" ? DETAIL : null}
    >
      <p>{`The ${showing} page`}</p>
    </AccountWindow>
  );
};

/**
 * The list of pages down the side of the window.
 *
 * @returns The list.
 */
const theList = () => screen.getByRole("navigation", { name: "What to change" });

beforeEach(() => {
  hasRoomForTwo.mockReset().mockReturnValue(true);
  told.onShow.mockReset();
  told.onClose.mockReset();
  told.onSignOut.mockReset();
});

describe("AccountWindow", () => {
  it("does what is chosen from the things to do, rather than moving to a page", async () => {
    render(<Kept />);

    await userEvent.setup().click(screen.getByRole("button", { name: "Sign out" }));

    expect(told.onSignOut).toHaveBeenCalledOnce();
    expect(told.onShow).not.toHaveBeenCalled();
    expect(screen.getByRole("heading", { name: "Profile", level: 2 })).toBeInTheDocument();
  });

  it("moves to a page when its row is chosen", async () => {
    render(<Kept />);

    await userEvent.setup().click(screen.getByRole("button", { name: "Appearance" }));

    expect(told.onShow).toHaveBeenCalledWith("appearance");
    expect(
      await screen.findByRole("heading", { name: "Appearance", level: 2 }),
    ).toBeInTheDocument();
    expect(screen.getByText("The appearance page")).toBeInTheDocument();
  });

  it("marks the row of the page showing", () => {
    render(<Kept opensOn="history" />);

    expect(within(theList()).getByRole("button", { name: "History" })).toHaveAttribute(
      "aria-current",
      "page",
    );
    expect(within(theList()).getByRole("button", { name: "Profile" })).not.toHaveAttribute(
      "aria-current",
    );
  });

  it("offers no way back while the list is beside the page", () => {
    render(<Kept />);

    expect(screen.queryByRole("button", { name: "Back" })).not.toBeInTheDocument();
  });

  it("closes when the close button is pressed", async () => {
    render(<Kept />);

    await userEvent.setup().click(screen.getByRole("button", { name: "Close" }));

    expect(told.onClose).toHaveBeenCalledOnce();
  });
});

describe("in a window too narrow for the list and a page together", () => {
  beforeEach(() => {
    hasRoomForTwo.mockReturnValue(false);
  });

  it("opens on the list where it is asked to, with no page beside it", () => {
    render(<Kept startsOnTheList />);

    expect(within(theList()).getByRole("button", { name: "Appearance" })).toBeInTheDocument();
    expect(screen.queryByRole("heading", { level: 2 })).not.toBeInTheDocument();
    expect(screen.queryByText("The profile page")).not.toBeInTheDocument();
  });

  it("marks no row as current while the list stands alone", () => {
    render(<Kept startsOnTheList />);

    expect(within(theList()).getByRole("button", { name: "Profile" })).not.toHaveAttribute(
      "aria-current",
    );
  });

  it("shows a chosen page in place of the list, and goes back to the list from it", async () => {
    const actor = userEvent.setup();

    render(<Kept startsOnTheList />);

    await actor.click(screen.getByRole("button", { name: "Appearance" }));

    expect(told.onShow).toHaveBeenCalledWith("appearance");
    expect(
      await screen.findByRole("heading", { name: "Appearance", level: 2 }),
    ).toBeInTheDocument();
    expect(screen.getByText("The appearance page")).toBeInTheDocument();
    expect(screen.queryByRole("navigation", { name: "What to change" })).not.toBeInTheDocument();

    await actor.click(screen.getByRole("button", { name: "Back" }));

    expect(theList()).toBeInTheDocument();
    expect(screen.queryByRole("heading", { level: 2 })).not.toBeInTheDocument();
  });

  it("opens straight onto the page otherwise, with a way back to the list", async () => {
    render(<Kept opensOn="history" />);

    expect(screen.getByRole("heading", { name: "History", level: 2 })).toBeInTheDocument();
    expect(screen.queryByRole("navigation", { name: "What to change" })).not.toBeInTheDocument();

    await userEvent.setup().click(screen.getByRole("button", { name: "Back" }));

    expect(within(theList()).getByRole("button", { name: "History" })).toBeInTheDocument();
  });

  it("stays on the list when something to do is chosen from it", async () => {
    render(<Kept startsOnTheList />);

    await userEvent.setup().click(screen.getByRole("button", { name: "Sign out" }));

    expect(told.onSignOut).toHaveBeenCalledOnce();
    expect(theList()).toBeInTheDocument();
    expect(screen.queryByRole("heading", { level: 2 })).not.toBeInTheDocument();
  });

  it("opens on the list again each time it is opened, wherever it was left", async () => {
    const actor = userEvent.setup();
    const { rerender } = render(<Kept startsOnTheList />);

    await actor.click(screen.getByRole("button", { name: "Appearance" }));
    await screen.findByRole("heading", { name: "Appearance", level: 2 });

    rerender(<Kept startsOnTheList isOpen={false} />);
    rerender(<Kept startsOnTheList />);

    expect(await screen.findByRole("navigation", { name: "What to change" })).toBeInTheDocument();
    expect(screen.queryByRole("heading", { level: 2 })).not.toBeInTheDocument();
  });
});
