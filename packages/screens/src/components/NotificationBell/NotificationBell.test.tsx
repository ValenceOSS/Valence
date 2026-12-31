import { verbatimMessage } from "@ValenceI18n/verbatimMessage";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { NotificationBell } from "@ValenceScreens/components/NotificationBell/NotificationBell";
import type { Notification } from "@ValenceContracts/schemas/Notification";

const aNotification = (overrides: Partial<Notification> = {}): Notification => ({
  id: "3f2504e0-4f89-41d3-9a0c-0305e82c3301",
  event: "media.added",
  title: verbatimMessage("Something new to watch"),
  body: verbatimMessage("12 episodes — The Office"),
  link: "/?show=s1",
  picture: null,
  createdAt: new Date().toISOString(),
  readAt: null,
  ...overrides,
});

const draw = (overrides: Partial<Parameters<typeof NotificationBell>[0]> = {}) => {
  const props = {
    notifications: [],
    unread: 0,
    onOpen: vi.fn(),
    onRead: vi.fn(),
    onReadAll: vi.fn(),
    onClearAll: vi.fn(),
    onFollow: vi.fn(),
    ...overrides,
  };

  render(<NotificationBell {...props} />);

  return props;
};

const open = async (user: ReturnType<typeof userEvent.setup>) => {
  await user.click(screen.getByRole("button", { name: /Notifications/u }));
};

describe("NotificationBell", () => {
  it("shows no count when there is nothing unread", () => {
    draw({ notifications: [aNotification({ readAt: new Date().toISOString() })] });

    expect(screen.queryByText("1")).not.toBeInTheDocument();
  });

  it("says how many are unread along with what it is", () => {
    draw({ unread: 3 });

    expect(screen.getByRole("button", { name: "Notifications, 3 unread" })).toBeInTheDocument();
  });

  it("stops counting past a point rather than reflowing the dock", () => {
    draw({ unread: 42 });

    expect(screen.getByText("9+")).toBeInTheDocument();
  });

  it("reads the list again when it is opened", async () => {
    const user = userEvent.setup();
    const { onOpen } = draw();

    await open(user);

    expect(onOpen).toHaveBeenCalled();
  });

  it("does not clear anything merely by being looked at", async () => {
    const user = userEvent.setup();
    const { onRead, onReadAll } = draw({ notifications: [aNotification()], unread: 1 });

    await open(user);

    expect(onRead).not.toHaveBeenCalled();
    expect(onReadAll).not.toHaveBeenCalled();
  });

  it("offers nothing to clear when nothing is unread", async () => {
    const user = userEvent.setup();

    draw({ notifications: [aNotification({ readAt: new Date().toISOString() })], unread: 0 });
    await open(user);

    expect(screen.queryByRole("button", { name: "Mark all read" })).not.toBeInTheDocument();
  });

  it("does not offer push where the browser or server cannot do it", async () => {
    const user = userEvent.setup();

    draw();
    await open(user);

    expect(screen.queryByRole("switch")).not.toBeInTheDocument();
  });

  it("offers nothing to clear when there is nothing on it", async () => {
    const user = userEvent.setup();

    draw({ notifications: [] });

    await open(user);

    expect(screen.queryByRole("button", { name: "Clear all" })).not.toBeInTheDocument();
  });
});
