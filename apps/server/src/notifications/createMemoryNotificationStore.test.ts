import { verbatimMessage } from "@ValenceI18n/verbatimMessage";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { createMemoryNotificationStore } from "./createMemoryNotificationStore";
import type { NotificationStore } from "./NotificationStore";

const someNews = {
  event: "media.added" as const,
  title: verbatimMessage("Something new to watch"),
  body: verbatimMessage("12 episodes · The Office"),
  link: "/?show=s1",
};

let store: NotificationStore;

beforeEach(() => {
  store = createMemoryNotificationStore({
    listAccountIds: () => Promise.resolve(["alice", "bob"]),
  });
});

describe("createMemoryNotificationStore", () => {
  it("tells everybody in-app before anybody has chosen anything", async () => {
    expect(await store.listWanting("media.added", "inApp")).toStrictEqual(["alice", "bob"]);
  });

  it("pushes to everybody before anybody has chosen, since only a device somebody allowed is woken", async () => {
    expect(await store.listWanting("media.added", "push")).toStrictEqual(["alice", "bob"]);
  });

  it("honours somebody turning in-app off", async () => {
    await store.writePreference("alice", { event: "media.added", inApp: false, push: false });

    expect(await store.listWanting("media.added", "inApp")).toStrictEqual(["bob"]);
  });

  it("honours somebody turning push off", async () => {
    await store.writePreference("alice", { event: "media.added", inApp: true, push: false });

    expect(await store.listWanting("media.added", "push")).toStrictEqual(["bob"]);
  });

  it("gives each account its own copy, because read state is personal", async () => {
    await store.notify(
      [
        { userId: "alice", profileId: null },
        { userId: "bob", profileId: null },
      ],
      someNews,
    );

    await store.markRead({ userId: "alice", profileId: null });

    expect(await store.countUnread({ userId: "alice", profileId: null })).toBe(0);
    expect(await store.countUnread({ userId: "bob", profileId: null })).toBe(1);
  });

  it("lists what somebody has been told, newest first", async () => {
    await store.notify([{ userId: "alice", profileId: null }], someNews);
    await store.notify([{ userId: "alice", profileId: null }], {
      ...someNews,
      body: verbatimMessage("later"),
    });

    const listed = await store.list({ userId: "alice", profileId: null }, 10);

    expect(listed).toHaveLength(2);
    expect(listed[0]?.body).toEqual("later");
  });

  it("shows nobody else what they were told", async () => {
    await store.notify([{ userId: "alice", profileId: null }], someNews);

    expect(await store.list({ userId: "bob", profileId: null }, 10)).toStrictEqual([]);
  });

  it("marks one without marking the rest", async () => {
    await store.notify([{ userId: "alice", profileId: null }], someNews);
    await store.notify([{ userId: "alice", profileId: null }], {
      ...someNews,
      body: verbatimMessage("second"),
    });

    const [newest] = await store.list({ userId: "alice", profileId: null }, 10);

    await store.markRead({ userId: "alice", profileId: null }, newest?.id ?? "");

    expect(await store.countUnread({ userId: "alice", profileId: null })).toBe(1);
  });

  it("keeps a browser against the account that agreed", async () => {
    await store.addPushEndpoint("alice", { endpoint: "https://push/1", p256dh: "k", auth: "a" });

    expect(await store.listPushEndpoints("alice")).toHaveLength(1);
    expect(await store.listPushEndpoints("bob")).toStrictEqual([]);
  });

  it("forgets a browser the push service says is gone", async () => {
    await store.addPushEndpoint("alice", { endpoint: "https://push/1", p256dh: "k", auth: "a" });

    await store.removePushEndpoint("alice", "https://push/1");

    expect(await store.listPushEndpoints("alice")).toStrictEqual([]);
  });

  it("keeps a browser somebody else asked to forget", async () => {
    await store.addPushEndpoint("alice", { endpoint: "https://push/1", p256dh: "k", auth: "a" });

    await store.removePushEndpoint("bob", "https://push/1");

    expect(await store.listPushEndpoints("alice")).toHaveLength(1);
  });

  it("counts one browser once however often it is offered", async () => {
    await store.addPushEndpoint("alice", { endpoint: "https://push/1", p256dh: "k", auth: "a" });
    await store.addPushEndpoint("alice", { endpoint: "https://push/1", p256dh: "k", auth: "a" });

    expect(await store.listPushEndpoints("alice")).toHaveLength(1);
  });
});

describe("clearing and expiring", () => {
  it("takes one off the bell for good", async () => {
    const store = createMemoryNotificationStore({ listAccountIds: () => Promise.resolve(["a"]) });
    const [written] = await store.notify([{ userId: "a", profileId: null }], {
      event: "media.added",
      title: verbatimMessage("A film"),
      body: verbatimMessage("arrived"),
      link: null,
    });

    await store.clear({ userId: "a", profileId: null }, written?.id);

    expect(await store.list({ userId: "a", profileId: null }, 10)).toEqual([]);
  });

  it("takes all of them off when asked for none in particular", async () => {
    const store = createMemoryNotificationStore({ listAccountIds: () => Promise.resolve(["a"]) });

    await store.notify([{ userId: "a", profileId: null }], {
      event: "media.added",
      title: verbatimMessage("One"),
      body: verbatimMessage(""),
      link: null,
    });
    await store.notify([{ userId: "a", profileId: null }], {
      event: "media.added",
      title: verbatimMessage("Two"),
      body: verbatimMessage(""),
      link: null,
    });

    await store.clear({ userId: "a", profileId: null });

    expect(await store.list({ userId: "a", profileId: null }, 10)).toEqual([]);
  });

  it("leaves what belongs to somebody else alone", async () => {
    const store = createMemoryNotificationStore({
      listAccountIds: () => Promise.resolve(["a", "b"]),
    });

    await store.notify(
      [
        { userId: "a", profileId: null },
        { userId: "b", profileId: null },
      ],
      {
        event: "media.added",
        title: verbatimMessage("One"),
        body: verbatimMessage(""),
        link: null,
      },
    );

    await store.clear({ userId: "a", profileId: null });

    expect(await store.list({ userId: "b", profileId: null }, 10)).toHaveLength(1);
  });

  it("forgets a notice nobody opened or cleared after ninety days", async () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-08-21T12:00:00.000Z"));

    const store = createMemoryNotificationStore({ listAccountIds: () => Promise.resolve(["a"]) });

    await store.notify([{ userId: "a", profileId: null }], {
      event: "media.added",
      title: verbatimMessage("One"),
      body: verbatimMessage(""),
      link: null,
    });

    vi.setSystemTime(new Date("2026-11-20T12:00:00.000Z"));

    expect(await store.list({ userId: "a", profileId: null }, 10)).toEqual([]);

    vi.useRealTimers();
  });

  it("keeps a notice until it is read or cleared, however long that takes", async () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-08-21T12:00:00.000Z"));

    const store = createMemoryNotificationStore({ listAccountIds: () => Promise.resolve(["a"]) });

    await store.notify([{ userId: "a", profileId: null }], {
      event: "media.added",
      title: verbatimMessage("One"),
      body: verbatimMessage(""),
      link: null,
    });

    vi.setSystemTime(new Date("2026-09-21T12:00:00.000Z"));

    expect(await store.list({ userId: "a", profileId: null }, 10)).toHaveLength(1);
    expect(await store.countUnread({ userId: "a", profileId: null })).toBe(1);

    vi.useRealTimers();
  });
});

describe("notifications for one profile", () => {
  it("shows a profile its own and the account’s, and nobody else’s on the account", async () => {
    const store = createMemoryNotificationStore();
    const note = {
      event: "requests.available" as const,
      title: verbatimMessage("t"),
      body: verbatimMessage("b"),
      link: null,
    };

    await store.notify([{ userId: "home", profileId: "kid" }], note);
    await store.notify([{ userId: "home", profileId: null }], note);

    expect(await store.countUnread({ userId: "home", profileId: "kid" })).toBe(2);
    expect(await store.countUnread({ userId: "home", profileId: "dad" })).toBe(1);
    expect(await store.countUnread({ userId: "home", profileId: null })).toBe(1);
  });

  it("marks read only what the profile could see", async () => {
    const store = createMemoryNotificationStore();
    const note = {
      event: "requests.available" as const,
      title: verbatimMessage("t"),
      body: verbatimMessage("b"),
      link: null,
    };

    await store.notify(
      [
        { userId: "home", profileId: "kid" },
        { userId: "home", profileId: "dad" },
      ],
      note,
    );
    await store.markRead({ userId: "home", profileId: "dad" });

    expect(await store.countUnread({ userId: "home", profileId: "kid" })).toBe(1);
  });
});
