import { describe, expect, it } from "vitest";
import {
  CustomWebhookHeaderSchema,
  WEBHOOK_EVENTS,
  WEBHOOK_EVENT_GROUPS,
  WEBHOOK_SUBSCRIBABLE_EVENTS,
  isSubscribableEvent,
  WEBHOOK_PAYLOAD_VERSION,
  WebhookPayloadSchema,
  WebhookFiltersSchema,
  WebhookSubscriptionSchema,
} from "@ValenceContracts/schemas/Webhook";

const anEnvelope = {
  version: WEBHOOK_PAYLOAD_VERSION,
  id: "3f2504e0-4f89-41d3-9a0c-0305e82c3301",
  occurredAt: "2026-08-14T20:00:00.000Z",
};

const aSubscription = {
  id: "3f2504e0-4f89-41d3-9a0c-0305e82c3302",
  name: "Discord",
  url: "https://discord.com/api/webhooks/1/abc",
  preset: "discord",
  events: ["job.failed"],
  enabled: true,
  createdAt: "2026-08-14T20:00:00.000Z",
  lastAttemptAt: null,
  lastStatus: null,
  lastError: null,
};

describe("WEBHOOK_EVENTS", () => {
  it("pairs everything that can break with the news that it mended", () => {
    const breakages = WEBHOOK_EVENTS.filter((event) => event.endsWith(".unreachable"));

    for (const breakage of breakages) {
      const recovery = breakage.replace(".unreachable", ".reachable");

      expect(WEBHOOK_EVENTS).toContain(recovery);
    }

    expect(breakages.length).toBeGreaterThan(0);
  });
});

describe("WebhookPayloadSchema", () => {
  it("reads a library that has not been told what arrived as one that says nothing arrived", () => {
    const payload = WebhookPayloadSchema.parse({
      ...anEnvelope,
      event: "library.scanned",
      data: {
        libraries: [
          {
            libraryId: "3f2504e0-4f89-41d3-9a0c-0305e82c3301",
            libraryName: "Films",
            added: 0,
            updated: 0,
            removed: 0,
            failed: 0,
          },
        ],
        added: 0,
        updated: 0,
        removed: 0,
        failed: 0,
      },
    });

    expect(payload.event).toBe("library.scanned");
    expect(payload.data).toMatchObject({
      libraries: [expect.objectContaining({ arrived: [], arrivedNotListed: 0 })],
    });
  });

  it("refuses an envelope from a version it does not speak", () => {
    const read = WebhookPayloadSchema.safeParse({
      ...anEnvelope,
      version: 2,
      event: "webhook.test",
      data: {},
    });

    expect(read.success).toBe(false);
  });
});

describe("WebhookSubscriptionSchema", () => {
  it("reads a subscription that has never been delivered to", () => {
    const subscription = WebhookSubscriptionSchema.parse(aSubscription);

    expect(subscription.lastAttemptAt).toBeNull();
    expect(subscription.lastStatus).toBeNull();
  });

  it("does not carry the signing secret", () => {
    const subscription = WebhookSubscriptionSchema.parse({
      ...aSubscription,
      secret: "whsec_should_not_survive",
    });

    expect(Object.keys(subscription)).not.toContain("secret");
  });
});

describe("WebhookFiltersSchema", () => {
  it("reads an empty object as a subscription that has chosen nothing in particular", () => {
    expect(WebhookFiltersSchema.parse({})).toStrictEqual({
      mediaAdded: "perScan",
      accounts: [],
      profiles: [],
      itemTypes: [],
    });
  });

  it("gives a subscription stored before filters existed the same filters as a new one", () => {
    const subscription = WebhookSubscriptionSchema.parse(aSubscription);

    expect(subscription.filters).toStrictEqual({
      mediaAdded: "perScan",
      accounts: [],
      profiles: [],
      itemTypes: [],
    });
  });
});

describe("WEBHOOK_EVENT_GROUPS", () => {
  const grouped = WEBHOOK_EVENT_GROUPS.flatMap((group) => [...group.events]);

  it("finds a home for every event somebody can subscribe to", () => {
    for (const event of WEBHOOK_SUBSCRIBABLE_EVENTS) {
      expect(grouped).toContain(event);
    }
  });

  it("does not offer the test delivery, which is a button rather than a subscription", () => {
    expect(grouped).not.toContain("webhook.test");
  });

  it("puts each event in one group only, so nothing is offered twice", () => {
    expect(new Set(grouped).size).toBe(grouped.length);
  });
});

describe("WEBHOOK_SUBSCRIBABLE_EVENTS", () => {
  it("leaves out the test delivery, which is sent by pressing a button", () => {
    expect(WEBHOOK_SUBSCRIBABLE_EVENTS).not.toContain("webhook.test");
  });

  it("offers everything else, so nothing real becomes unsubscribable by accident", () => {
    for (const event of WEBHOOK_EVENTS) {
      if (event !== "webhook.test") {
        expect(WEBHOOK_SUBSCRIBABLE_EVENTS).toContain(event);
      }
    }
  });
});

describe("isSubscribableEvent", () => {
  it("agrees with the list, so the two cannot drift apart", () => {
    for (const event of WEBHOOK_EVENTS) {
      const listed = WEBHOOK_SUBSCRIBABLE_EVENTS.some((offered) => offered === event);

      expect(isSubscribableEvent(event)).toBe(listed);
    }
  });
});

describe("WebhookPayloadSchema, somebody opening and closing Valence", () => {
  const aSession = {
    accountId: "account-1",
    accountName: "Dan",
    profileId: "profile-1",
    profileName: "Connie",
    clientId: "tab-1",
    deviceLabel: "Connie's iPhone",
  };

  it("takes a session that says nothing about share links as one that came in by neither", () => {
    const payload = WebhookPayloadSchema.parse({
      ...anEnvelope,
      event: "session.started",
      data: aSession,
    });

    expect(payload.data).toMatchObject({ guestOf: null, viaShare: null });
  });

  it("refuses a visit that lasted less than no time", () => {
    expect(
      WebhookPayloadSchema.safeParse({
        ...anEnvelope,
        event: "session.ended",
        data: { ...aSession, lastedSeconds: -1 },
      }).success,
    ).toBe(false);
  });
});

describe("WebhookPayloadSchema, where somebody came from", () => {
  const aSession = {
    accountId: "account-1",
    accountName: "Dan",
    profileId: null,
    profileName: null,
    clientId: "tab-1",
    deviceLabel: "Connie's iPhone",
  };

  it("takes a session that names no address as one that came from nowhere known", () => {
    const payload = WebhookPayloadSchema.parse({
      ...anEnvelope,
      event: "session.started",
      data: aSession,
    });

    expect(payload.data).toMatchObject({ address: null });
  });
});

describe("CustomWebhookHeaderSchema", () => {
  it("refuses a name that is not a header name, or one Valence sets itself", () => {
    for (const name of [
      "X Api Key",
      "X-Token:",
      "Content-Length",
      "transfer-encoding",
      "X-Valence-Signature",
    ]) {
      expect(CustomWebhookHeaderSchema.safeParse({ name, value: "a" }).success).toBe(false);
    }
  });

  it("refuses a value holding a line break", () => {
    expect(CustomWebhookHeaderSchema.safeParse({ name: "X-Token", value: "a\r\nb" }).success).toBe(
      false,
    );
  });
});
