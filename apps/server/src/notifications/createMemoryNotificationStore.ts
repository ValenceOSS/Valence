import { randomUUID } from "node:crypto";
import {
  DEFAULT_NOTIFICATION_PREFERENCE,
  NOTIFICATION_EVENTS,
} from "@ValenceContracts/schemas/Notification";
import type { Notification } from "@ValenceContracts/schemas/Notification";
import { keptSince } from "@ValenceServer/notifications/keptSince";
import type {
  NotificationRecipient,
  NotificationStore,
  Phone,
  PushEndpoint,
} from "@ValenceServer/notifications/NotificationStore";

type CreateMemoryNotificationStoreOptions = {
  listAccountIds?: () => Promise<string[]>;
};

/**
 * Notifications held in memory, so the routes can be exercised without Postgres.
 *
 * @param state - Anything already notified.
 * @returns The notification store.
 */
const createMemoryNotificationStore = ({
  listAccountIds = () => Promise.resolve([]),
}: CreateMemoryNotificationStoreOptions = {}): NotificationStore => {
  const notifications = new Map<
    string,
    { userId: string; profileId: string | null; notification: Notification }
  >();

  const isMeantFor = (
    held: { userId: string; profileId: string | null },
    whose: NotificationRecipient,
  ): boolean =>
    held.userId === whose.userId && (held.profileId === null || held.profileId === whose.profileId);
  const preferences = new Map<string, { inApp: boolean; push: boolean }>();
  const endpoints = new Map<string, { userId: string; endpoint: PushEndpoint }>();
  const phones = new Map<string, { userId: string; phone: Phone }>();

  const preferenceKey = (userId: string, event: string) => `${userId}:${event}`;

  const forgetTheOldest = (userId: string): void => {
    const since = keptSince(new Date()).getTime();

    for (const [id, held] of notifications) {
      if (held.userId === userId && new Date(held.notification.createdAt).getTime() < since) {
        notifications.delete(id);
      }
    }
  };

  return {
    listWanting: async (event, transport) => {
      const accounts = await listAccountIds();

      return accounts.filter((userId) => {
        const held =
          preferences.get(preferenceKey(userId, event)) ?? DEFAULT_NOTIFICATION_PREFERENCE;

        return held[transport];
      });
    },

    notify: (recipients, { event, title, body, link, picture = null }) => {
      const written = recipients.map(({ userId, profileId }) => {
        const notification: Notification = {
          id: randomUUID(),
          event,
          title,
          body,
          link,
          picture,
          createdAt: new Date().toISOString(),
          readAt: null,
        };

        notifications.set(notification.id, { userId, profileId, notification });

        return notification;
      });

      return Promise.resolve(written);
    },

    list: (whose, limit) => {
      forgetTheOldest(whose.userId);

      return Promise.resolve(
        [...notifications.values()]
          .filter((held) => isMeantFor(held, whose))
          .map((held) => held.notification)
          .reverse()
          .slice(0, limit),
      );
    },

    countUnread: (whose) => {
      forgetTheOldest(whose.userId);

      return Promise.resolve(
        [...notifications.values()].filter(
          (held) => isMeantFor(held, whose) && held.notification.readAt === null,
        ).length,
      );
    },

    markRead: (whose, notificationId) => {
      const at = new Date().toISOString();

      for (const [id, held] of notifications) {
        const mine = isMeantFor(held, whose);
        const chosen = notificationId === undefined || notificationId === id;

        if (mine && chosen && held.notification.readAt === null) {
          notifications.set(id, { ...held, notification: { ...held.notification, readAt: at } });
        }
      }

      return Promise.resolve();
    },

    clear: (whose, notificationId) => {
      for (const [id, held] of notifications) {
        const mine = isMeantFor(held, whose);
        const chosen = notificationId === undefined || notificationId === id;

        if (mine && chosen) {
          notifications.delete(id);
        }
      }

      return Promise.resolve();
    },

    readPreferences: (userId) =>
      Promise.resolve(
        NOTIFICATION_EVENTS.flatMap((event) => {
          const held = preferences.get(preferenceKey(userId, event));

          return held === undefined ? [] : [{ event, inApp: held.inApp, push: held.push }];
        }),
      ),

    writePreference: (userId, { event, inApp, push }) => {
      preferences.set(preferenceKey(userId, event), { inApp, push });

      return Promise.resolve();
    },

    addPushEndpoint: (userId, endpoint) => {
      endpoints.set(endpoint.endpoint, { userId, endpoint });

      return Promise.resolve();
    },

    listPushEndpoints: (userId) =>
      Promise.resolve(
        [...endpoints.values()]
          .filter((held) => held.userId === userId)
          .map((held) => held.endpoint),
      ),

    removePushEndpoint: (userId, endpoint) => {
      if (endpoints.get(endpoint)?.userId === userId) {
        endpoints.delete(endpoint);
      }

      return Promise.resolve();
    },

    addPhone: ({ userId, profileId }, phone) => {
      phones.set(phone.token, { userId, phone: { ...phone, profileId } });

      return Promise.resolve();
    },

    listPhones: (userId) =>
      Promise.resolve(
        [...phones.values()].filter((held) => held.userId === userId).map((held) => held.phone),
      ),

    removePhone: (userId, token) => {
      if (phones.get(token)?.userId === userId) {
        phones.delete(token);
      }

      return Promise.resolve();
    },
  };
};

export { createMemoryNotificationStore };
