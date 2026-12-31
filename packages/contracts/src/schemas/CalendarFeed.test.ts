import { describe, expect, it } from "vitest";
import { CalendarFeedSchema } from "@ValenceContracts/schemas/CalendarFeed";

const FEED = { token: "a-token", createdAt: "2026-10-02T10:00:00.000Z", lastReadAt: null };

describe("CalendarFeedSchema", () => {
  it("reads a link whose token can no longer be opened as having none", () => {
    expect(CalendarFeedSchema.parse({ ...FEED, token: null }).token).toBeNull();
    expect(CalendarFeedSchema.safeParse({ ...FEED, token: "" }).success).toBe(false);
  });
});
