import { verbatimMessage } from "@ValenceI18n/verbatimMessage";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, renderHook, waitFor } from "@testing-library/react-native";
import { useArrivals } from "@ValenceTv/notifications/useArrivals";
import type { ReactNode } from "react";
import type { Notification } from "@ValenceContracts/schemas/Notification";

const mockInbox: { notifications: Notification[] } = { notifications: [] };

const mockMarkRead = jest.fn<Promise<number>, [string | undefined]>(() => Promise.resolve(1));

jest.mock("@ValenceClient/notifications/fetchNotifications", () => ({
  ...jest.requireActual<object>("@ValenceClient/notifications/fetchNotifications"),
  fetchNotifications: () =>
    Promise.resolve({
      notifications: [...mockInbox.notifications],
      unread: mockInbox.notifications.length,
    }),
  markNotificationsRead: (id?: string) => mockMarkRead(id),
}));

const aNotice = (id: string, overrides: Partial<Notification> = {}): Notification => ({
  id,
  event: "requests.available",
  title: verbatimMessage("Dune is here"),
  body: verbatimMessage("Ready to watch"),
  link: "/?item=dune",
  picture: null,
  createdAt: "2026-09-23T00:00:00.000Z",
  readAt: null,
  ...overrides,
});

const OLD = aNotice("00000000-0000-4000-8000-000000000001");

/**
 * An invitation into a watch party, sent so long ago.
 *
 * @param id - The notice.
 * @param agoMs - How long ago it was sent.
 * @returns The notice.
 */
const anInvitation = (id: string, agoMs: number): Notification =>
  aNotice(id, {
    event: "party.invited",
    link: "/watch/00000000-0000-4000-8000-000000000006?party=abc",
    createdAt: new Date(Date.now() - agoMs).toISOString(),
  });

const NEW = aNotice("00000000-0000-4000-8000-000000000002");

const settle = async (): Promise<void> => {
  await act(async () => {
    await new Promise((settled) => {
      setTimeout(settled, 10);
    });
  });
};

const withTheInbox = async () => {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false, gcTime: Infinity } },
  });
  const WithTheCache = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={client}>{children}</QueryClientProvider>
  );

  WithTheCache.displayName = "WithTheCache";

  const drawn = await renderHook(() => useArrivals(), { wrapper: WithTheCache });

  await waitFor(() => {
    expect(client.getQueryData(["notifications", "inbox"])).toBeDefined();
  });
  await settle();

  const arrives = async (notices: Notification[]): Promise<void> => {
    mockInbox.notifications = notices;
    await act(async () => {
      await client.refetchQueries({ queryKey: ["notifications", "inbox"] });
    });
    await settle();
  };

  return { ...drawn, arrives };
};

beforeEach(() => {
  mockInbox.notifications = [OLD];
  mockMarkRead.mockClear();
});

describe("useArrivals", () => {
  it("does not announce what was already in the inbox", async () => {
    const { result } = await withTheInbox();

    expect(result.current.arrival).toBeNull();
  });

  it("announces something that arrives, once, and marks it read", async () => {
    const { result, arrives } = await withTheInbox();

    await arrives([NEW, OLD]);

    expect(result.current.arrival).toEqual(NEW);
    expect(mockMarkRead).toHaveBeenCalledWith(NEW.id);

    await act(() => {
      result.current.dismiss();
    });
    await arrives([NEW, OLD]);

    expect(result.current.arrival).toBeNull();
    expect(mockMarkRead).toHaveBeenCalledTimes(1);
  });

  it("announces only arrivals of what was asked for, not yet read", async () => {
    const { result, arrives } = await withTheInbox();

    await arrives([
      aNotice("00000000-0000-4000-8000-000000000003", { event: "media.added" }),
      aNotice("00000000-0000-4000-8000-000000000004", { readAt: "2026-09-23T01:00:00.000Z" }),
      OLD,
    ]);

    expect(result.current.arrival).toBeNull();
    expect(mockMarkRead).not.toHaveBeenCalled();
  });

  it("announces an invitation into a party, which is the only way a television hears of one", async () => {
    const { result, arrives } = await withTheInbox();
    const invitation = anInvitation("00000000-0000-4000-8000-000000000005", 0);

    await arrives([invitation, OLD]);

    expect(result.current.arrival).toEqual(invitation);
  });

  it("announces an unread invitation from the last few minutes that came before it opened", async () => {
    const invitation = anInvitation("00000000-0000-4000-8000-000000000007", 2 * 60_000);

    mockInbox.notifications = [invitation, OLD];

    const { result } = await withTheInbox();

    await waitFor(() => {
      expect(result.current.arrival).toEqual(invitation);
    });
  });

  it("leaves alone an invitation whose party has likely moved on", async () => {
    const { result, arrives } = await withTheInbox();

    await arrives([anInvitation("00000000-0000-4000-8000-000000000008", 60 * 60_000), OLD]);

    expect(result.current.arrival).toBeNull();
  });
});
