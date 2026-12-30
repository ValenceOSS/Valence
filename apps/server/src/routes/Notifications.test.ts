import { verbatimMessage } from "@ValenceI18n/verbatimMessage";
import { describe, expect, it } from "vitest";
import { z } from "zod";
import { createApp } from "@ValenceServer/App";
import { createMemoryAuth } from "@ValenceServer/auth/createMemoryAuth";
import { signUpForTest, TEST_ORIGIN } from "@ValenceServer/auth/signUpForTest";
import { createMemoryLibraryService } from "@ValenceServer/library/createMemoryLibraryService";
import { createMemoryPlaybackService } from "@ValenceServer/playback/createMemoryPlaybackService";
import { createMemoryWatchProgressService } from "@ValenceServer/progress/createMemoryWatchProgressService";
import { createMemoryFavouriteService } from "@ValenceServer/favourites/createMemoryFavouriteService";
import { createMemoryRatingService } from "@ValenceServer/ratings/createMemoryRatingService";
import { createMemorySegmentService } from "@ValenceServer/segments/createMemorySegmentService";
import { createMemorySubtitleService } from "@ValenceServer/subtitles/createMemorySubtitleService";
import { createMemoryNotificationStore } from "@ValenceServer/notifications/createMemoryNotificationStore";
import { createPushDeliveries } from "@ValenceServer/notifications/createPushDeliveries";
import {
  NotificationPreferenceSchema,
  NotificationSchema,
} from "@ValenceContracts/schemas/Notification";

const ListSchema = z.object({
  notifications: z.array(NotificationSchema),
  unread: z.number(),
});

const PreferencesSchema = z.object({
  preferences: z.array(NotificationPreferenceSchema),
  pushPublicKey: z.string(),
});

const someNews = {
  event: "media.added" as const,
  title: verbatimMessage("Something new to watch"),
  body: verbatimMessage("12 episodes — The Office"),
  link: "/?show=s1",
};

const signedIn = async () => {
  const { auth, settings, store } = createMemoryAuth();
  const notifications = createMemoryNotificationStore({
    listAccountIds: () => Promise.resolve(store.user.map((row) => row.id)),
  });

  const pushDeliveries = createPushDeliveries();
  const app = createApp({
    auth,
    settings,
    notifications,
    pushDeliveries,
    readPushPublicKey: () => Promise.resolve("a-public-key"),
    countUsers: () => Promise.resolve(1),
    promoteToAdmin: () => Promise.resolve(null),
    library: createMemoryLibraryService(),
    playback: createMemoryPlaybackService(),
    segments: createMemorySegmentService(),
    subtitles: createMemorySubtitleService({}),
    progress: createMemoryWatchProgressService(),
    favourites: createMemoryFavouriteService(),
    ratings: createMemoryRatingService(),
  });

  const cookie = await signUpForTest(app, auth);

  const request = (path: string, method = "GET", body?: object) =>
    app.request(`${TEST_ORIGIN}${path}`, {
      method,
      headers: {
        cookie,
        origin: TEST_ORIGIN,
        ...(body === undefined ? {} : { "content-type": "application/json" }),
      },
      ...(body === undefined ? {} : { body: JSON.stringify(body) }),
    });

  return {
    app,
    auth,
    request,
    notifications,
    pushDeliveries,
    accountId: store.user[0]?.id ?? "",
  };
};

describe("push subscriptions", () => {
  it("does not let one account forget a browser belonging to another", async () => {
    const { app, auth, request, notifications, accountId } = await signedIn();

    await request("/api/notifications/push", "POST", {
      endpoint: "https://93.184.216.34/mine",
      p256dh: "k",
      auth: "a",
    });

    const theirs = await signUpForTest(app, auth, {
      name: "Someone else",
      email: "else@valence.local",
      password: "a-long-enough-password",
    });

    const response = await app.request(`${TEST_ORIGIN}/api/notifications/push`, {
      method: "DELETE",
      headers: { cookie: theirs, origin: TEST_ORIGIN, "content-type": "application/json" },
      body: JSON.stringify({ endpoint: "https://93.184.216.34/mine" }),
    });

    expect(theirs).not.toBe("");
    expect(response.status).toBe(204);
    expect(await notifications.listPushEndpoints(accountId)).toHaveLength(1);
  });

  it("forgets a browser for the account that registered it", async () => {
    const { request, notifications, accountId } = await signedIn();

    await request("/api/notifications/push", "POST", {
      endpoint: "https://93.184.216.34/mine",
      p256dh: "k",
      auth: "a",
    });

    await request("/api/notifications/push", "DELETE", { endpoint: "https://93.184.216.34/mine" });

    expect(await notifications.listPushEndpoints(accountId)).toStrictEqual([]);
  });
});

describe("registering a browser", () => {
  it.each(["https://10.0.0.5/push", "https://169.254.169.254/", "http://93.184.216.34/push"])(
    "will not register %s, which is not a public push service",
    async (endpoint) => {
      const { request, notifications, accountId } = await signedIn();

      expect(
        (await request("/api/notifications/push", "POST", { endpoint, p256dh: "k", auth: "a" }))
          .status,
      ).toBe(400);
      expect(await notifications.listPushEndpoints(accountId)).toStrictEqual([]);
    },
  );
});

describe("the notification routes", () => {
  it("has nothing to show somebody nothing has happened to", async () => {
    const { request } = await signedIn();

    const read = ListSchema.parse(await (await request("/api/notifications")).json());

    expect(read.notifications).toStrictEqual([]);
    expect(read.unread).toBe(0);
  });

  it("shows what this account was told", async () => {
    const { request, notifications, accountId } = await signedIn();

    await notifications.notify([{ userId: accountId, profileId: null }], someNews);

    const read = ListSchema.parse(await (await request("/api/notifications")).json());

    expect(read.notifications[0]?.body.message).toContain("The Office");
    expect(read.unread).toBe(1);
  });

  it("does not show somebody else what they were told", async () => {
    const { request, notifications } = await signedIn();

    await notifications.notify([{ userId: "somebody-else", profileId: null }], someNews);

    const read = ListSchema.parse(await (await request("/api/notifications")).json());

    expect(read.notifications).toStrictEqual([]);
  });

  it("clears the lot", async () => {
    const { request, notifications, accountId } = await signedIn();

    await notifications.notify([{ userId: accountId, profileId: null }], someNews);
    await notifications.notify([{ userId: accountId, profileId: null }], someNews);

    const response = await request("/api/notifications/read", "POST", {});

    expect(z.object({ unread: z.number() }).parse(await response.json()).unread).toBe(0);
  });

  it("clears one without clearing the rest", async () => {
    const { request, notifications, accountId } = await signedIn();

    await notifications.notify([{ userId: accountId, profileId: null }], someNews);
    await notifications.notify([{ userId: accountId, profileId: null }], someNews);

    const [newest] = await notifications.list({ userId: accountId, profileId: null }, 10);

    const response = await request("/api/notifications/read", "POST", { id: newest?.id });

    expect(z.object({ unread: z.number() }).parse(await response.json()).unread).toBe(1);
  });

  it("answers the defaults for an account that has chosen nothing", async () => {
    const { request } = await signedIn();

    const read = PreferencesSchema.parse(
      await (await request("/api/notifications/preferences")).json(),
    );

    expect(read.preferences).toStrictEqual([
      { event: "media.added", inApp: true, push: true },
      { event: "party.invited", inApp: true, push: true },
      { event: "sharing.withdrawn", inApp: true, push: true },
      { event: "requests.available", inApp: true, push: true },
      { event: "downloads.ready", inApp: true, push: true },
      { event: "requests.albumsFound", inApp: true, push: true },
      { event: "plugins.message", inApp: true, push: true },
      { event: "profiles.pinLocked", inApp: true, push: true },
    ]);
  });

  it("hands a browser the key it needs to subscribe", async () => {
    const { request } = await signedIn();

    const read = PreferencesSchema.parse(
      await (await request("/api/notifications/preferences")).json(),
    );

    expect(read.pushPublicKey).toBe("a-public-key");
  });

  it("remembers what somebody chose", async () => {
    const { request } = await signedIn();

    await request("/api/notifications/preferences", "PUT", {
      event: "media.added",
      inApp: false,
      push: true,
    });

    const read = PreferencesSchema.parse(
      await (await request("/api/notifications/preferences")).json(),
    );

    expect(read.preferences[0]).toStrictEqual({ event: "media.added", inApp: false, push: true });
  });

  it("registers a browser and forgets it again", async () => {
    const { request, notifications, accountId } = await signedIn();
    const endpoint = "https://93.184.216.34/abc";

    expect(
      (await request("/api/notifications/push", "POST", { endpoint, p256dh: "k", auth: "a" }))
        .status,
    ).toBe(204);
    expect(await notifications.listPushEndpoints(accountId)).toHaveLength(1);

    expect((await request("/api/notifications/push", "DELETE", { endpoint })).status).toBe(204);
    expect(await notifications.listPushEndpoints(accountId)).toStrictEqual([]);
  });

  it("refuses somebody who is not signed in", async () => {
    const { app } = await signedIn();

    const response = await app.request(`${TEST_ORIGIN}/api/notifications`, {
      headers: { origin: TEST_ORIGIN },
    });

    expect(response.status).toBe(401);
  });
});

describe("phones", () => {
  it("registers a phone against the account and the profile it is signed in as", async () => {
    const { request, notifications, accountId } = await signedIn();
    const token = "a".repeat(64);

    expect(
      (await request("/api/notifications/phones", "POST", { platform: "apple", token })).status,
    ).toBe(204);
    expect(await notifications.listPhones(accountId)).toMatchObject([
      { platform: "apple", token, environment: "production" },
    ]);

    await request("/api/notifications/phones", "DELETE", { token });

    expect(await notifications.listPhones(accountId)).toEqual([]);
  });

  it("reads a delivery back to whoever it was for, and to nobody else", async () => {
    const { request, pushDeliveries, accountId } = await signedIn();
    const mine = "6ba7b810-9dad-11d1-80b4-00c04fd430c8";
    const theirs = "6ba7b811-9dad-11d1-80b4-00c04fd430c8";

    pushDeliveries.keep(mine, { userId: accountId, profileId: null }, someNews);
    pushDeliveries.keep(theirs, { userId: "somebody-else", profileId: null }, someNews);

    const read = await request(`/api/notifications/deliveries/${mine}`);

    expect(read.status).toBe(200);
    expect(await read.json()).toEqual(someNews);
    expect((await request(`/api/notifications/deliveries/${theirs}`)).status).toBe(404);
  });
});
