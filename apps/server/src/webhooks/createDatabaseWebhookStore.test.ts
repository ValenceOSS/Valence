import { describe, expect, it } from "vitest";
import { aMigratedDatabase } from "@ValenceServer/db/aMigratedDatabase";
import { createDatabaseWebhookStore } from "@ValenceServer/webhooks/createDatabaseWebhookStore";
import type { CustomWebhook } from "@ValenceContracts/schemas/Webhook";

const STARTING_POSTGRES_MS = 60_000;

const A_SUBSCRIPTION = {
  name: "Discord",
  url: "https://discord.com/api/webhooks/1/abc",
  preset: "discord",
  events: ["job.failed"],
} as const;

const CUSTOM: CustomWebhook = {
  method: "PUT",
  format: "text",
  template: "{{title}}",
  headers: [
    { name: "Authorization", value: "Bearer token", isSecret: true },
    { name: "X-Source", value: "valence", isSecret: false },
  ],
  isSigned: false,
};

const A_FAILURE = {
  event: "job.failed",
  data: {
    kind: "library.scan",
    label: "Scan for changes",
    jobId: "job-1",
    subject: null,
    subjectName: null,
    reason: "no space left",
  },
} as const;

const LANDED = { ok: true, status: 200, error: null };

const REFUSED = { ok: false, status: 503, error: "The receiver answered 503." };

const anOccurrence = (eventId: string, subscriptionId: string) => ({
  subscriptionId,
  eventId,
  event: "job.failed" as const,
  body: JSON.stringify({ id: eventId, event: "job.failed" }),
});

describe("createDatabaseWebhookStore", () => {
  it(
    "answers a subscription as it is once changed, and nothing for one that never was",
    async () => {
      const store = createDatabaseWebhookStore(await aMigratedDatabase());
      const { subscription } = await store.create({ ...A_SUBSCRIPTION, events: ["job.failed"] });

      expect(
        await store.update(subscription.id, { name: "Renamed", enabled: false }),
      ).toMatchObject({
        id: subscription.id,
        name: "Renamed",
        enabled: false,
        url: A_SUBSCRIPTION.url,
      });
      expect(await store.update("missing", { enabled: false })).toBeNull();
    },
    STARTING_POSTGRES_MS,
  );

  it(
    "says whether a removal found anything to remove",
    async () => {
      const store = createDatabaseWebhookStore(await aMigratedDatabase());
      const { subscription } = await store.create({ ...A_SUBSCRIPTION, events: ["job.failed"] });

      expect(await store.remove(subscription.id)).toBe(true);
      expect(await store.remove(subscription.id)).toBe(false);
    },
    STARTING_POSTGRES_MS,
  );

  it(
    "counts a retry as another try at the same delivery, and tells two events apart",
    async () => {
      const store = createDatabaseWebhookStore(await aMigratedDatabase());
      const { subscription } = await store.create({ ...A_SUBSCRIPTION, events: ["job.failed"] });

      await store.recordDelivery(anOccurrence("event-1", subscription.id), REFUSED);
      await store.recordDelivery(anOccurrence("event-1", subscription.id), REFUSED);
      await store.recordDelivery(anOccurrence("event-1", subscription.id), LANDED);
      await store.recordDelivery(anOccurrence("event-2", subscription.id), REFUSED);

      const filed = await store.listDeliveries(subscription.id, 10);

      expect(filed).toHaveLength(2);
      expect(filed.map((one) => one.attempts).sort()).toStrictEqual([1, 3]);
      expect(filed.find((one) => one.attempts === 3)).toMatchObject({ ok: true, status: 200 });
    },
    STARTING_POSTGRES_MS,
  );

  it(
    "prunes deliveries last tried before the cut-off, answering how many went",
    async () => {
      const store = createDatabaseWebhookStore(await aMigratedDatabase());
      const { subscription } = await store.create({ ...A_SUBSCRIPTION, events: ["job.failed"] });

      await store.recordDelivery(anOccurrence("event-1", subscription.id), LANDED);
      await store.recordDelivery(anOccurrence("event-2", subscription.id), LANDED);

      expect(await store.pruneDeliveries(new Date(Date.now() - 60_000))).toBe(0);
      expect(await store.pruneDeliveries(new Date(Date.now() + 60_000))).toBe(2);
      expect(await store.listDeliveries(subscription.id, 10)).toStrictEqual([]);
    },
    STARTING_POSTGRES_MS,
  );
  it(
    "keeps a subscription off the local network until it is allowed",
    async () => {
      const store = createDatabaseWebhookStore(await aMigratedDatabase());
      const { subscription } = await store.create({ ...A_SUBSCRIPTION, events: ["job.failed"] });

      expect(subscription.reachesLocalNetwork).toBe(false);
      expect((await store.readTarget(subscription.id))?.reachesLocalNetwork).toBe(false);

      const changed = await store.update(subscription.id, { reachesLocalNetwork: true });

      expect(changed?.reachesLocalNetwork).toBe(true);
      expect((await store.readTarget(subscription.id))?.reachesLocalNetwork).toBe(true);
    },
    STARTING_POSTGRES_MS,
  );
  it(
    "stores a Custom setup, shows it with its secrets hidden and keeps a secret saved back empty",
    async () => {
      const store = createDatabaseWebhookStore(await aMigratedDatabase());
      const { subscription } = await store.create({
        ...A_SUBSCRIPTION,
        preset: "custom",
        events: ["job.failed"],
        custom: CUSTOM,
      });

      expect(subscription.custom?.headers[0]?.value).toBe("");
      expect((await store.list())[0]?.custom?.headers[0]?.value).toBe("");
      expect((await store.readTarget(subscription.id))?.custom).toStrictEqual(CUSTOM);

      const shown = subscription.custom;

      if (shown === null) {
        throw new Error("No setup was shown.");
      }

      const changed = await store.update(subscription.id, {
        custom: { ...shown, template: "{{summary}}" },
      });

      expect(changed?.custom?.template).toBe("{{summary}}");
      expect((await store.readTarget(subscription.id))?.custom?.headers[0]?.value).toBe(
        "Bearer token",
      );
    },
    STARTING_POSTGRES_MS,
  );

  it(
    "reads a subscription made before Custom setups as having none",
    async () => {
      const store = createDatabaseWebhookStore(await aMigratedDatabase());
      const { subscription } = await store.create({ ...A_SUBSCRIPTION, events: ["job.failed"] });

      expect((await store.list())[0]?.custom).toBeNull();
      expect((await store.readTarget(subscription.id))?.custom).toBeNull();
    },
    STARTING_POSTGRES_MS,
  );

  it(
    "tells only a subscription that is on and asked for the event, and delivers to no other",
    async () => {
      const store = createDatabaseWebhookStore(await aMigratedDatabase());
      const wanting = await store.create({ ...A_SUBSCRIPTION, events: ["job.failed"] });
      const turnedOff = await store.create({ ...A_SUBSCRIPTION, events: ["job.failed"] });
      const removed = await store.create({ ...A_SUBSCRIPTION, events: ["job.failed"] });

      await store.create({ ...A_SUBSCRIPTION, events: ["job.completed"] });
      await store.update(turnedOff.subscription.id, { enabled: false });
      await store.remove(removed.subscription.id);

      expect(await store.listenersFor(A_FAILURE)).toStrictEqual([wanting.subscription.id]);
      expect((await store.readTarget(wanting.subscription.id))?.url).toBe(A_SUBSCRIPTION.url);
      expect(await store.readTarget(turnedOff.subscription.id)).toBeNull();
      expect(await store.readTarget(removed.subscription.id)).toBeNull();
    },
    STARTING_POSTGRES_MS,
  );

  it(
    "keeps one subscription out of another’s history, and gives back the exact bytes it sent",
    async () => {
      const store = createDatabaseWebhookStore(await aMigratedDatabase());
      const mine = (await store.create({ ...A_SUBSCRIPTION, events: ["job.failed"] })).subscription;
      const theirs = (await store.create({ ...A_SUBSCRIPTION, events: ["job.failed"] }))
        .subscription;
      const body = '{ "id":"event-1",  "label": "Café ☕" }\n';

      await store.recordDelivery({ ...anOccurrence("event-1", mine.id), body }, LANDED);

      const [filed] = await store.listDeliveries(mine.id, 10);

      expect(await store.listDeliveries(theirs.id, 10)).toStrictEqual([]);
      expect(await store.readDeliveryBody(theirs.id, filed?.id ?? "")).toBeNull();
      expect(await store.readDeliveryBody(mine.id, filed?.id ?? "")).toBe(body);

      await store.recordDelivery(anOccurrence("event-1", theirs.id), REFUSED);
      await store.recordDelivery(anOccurrence("event-2", mine.id), LANDED);
      await store.recordDelivery(anOccurrence("event-3", mine.id), LANDED);

      expect(await store.listDeliveries(mine.id, 10)).toHaveLength(3);
      expect(await store.listDeliveries(mine.id, 2)).toHaveLength(2);
      expect(await store.listDeliveries(theirs.id, 10)).toMatchObject([{ attempts: 1, ok: false }]);
    },
    STARTING_POSTGRES_MS,
  );

  it(
    "answers the secret once, on creation, and keeps it through a change",
    async () => {
      const store = createDatabaseWebhookStore(await aMigratedDatabase());
      const { secret, subscription } = await store.create({
        ...A_SUBSCRIPTION,
        events: ["job.failed"],
      });
      const changed = await store.update(subscription.id, {
        url: "https://elsewhere.example.com/hook",
        events: ["job.completed"],
      });

      expect(secret).not.toBe("");
      expect(changed?.events).toStrictEqual(["job.completed"]);
      expect(JSON.stringify([subscription, changed, await store.list()])).not.toContain(secret);
      expect(await store.readTarget(subscription.id)).toMatchObject({
        url: "https://elsewhere.example.com/hook",
        secret,
      });
    },
    STARTING_POSTGRES_MS,
  );
});
