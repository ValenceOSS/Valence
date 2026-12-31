import { beforeEach, describe, expect, it, vi } from "vitest";
import { notificationQueries } from "@ValenceClient/query/notificationQueries";

const fetchNotifications = vi.hoisted(() => vi.fn());
const fetchNotificationSettings = vi.hoisted(() => vi.fn());

vi.mock("@ValenceClient/notifications/fetchNotifications", () => ({
  fetchNotifications,
  fetchNotificationSettings,
}));

beforeEach(() => {
  vi.clearAllMocks();

  fetchNotifications.mockResolvedValue({ notifications: [], unread: 0 });
  fetchNotificationSettings.mockResolvedValue({ pushPublicKey: "key", preferences: [] });
});

describe("notificationQueries", () => {
  it("holds both under one key, so one arriving refreshes both", () => {
    expect(notificationQueries.inbox().queryKey.slice(0, 1)).toEqual(notificationQueries.key);
    expect(notificationQueries.settings().queryKey.slice(0, 1)).toEqual(notificationQueries.key);
  });
});
