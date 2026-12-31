import { mayHearTopic, splitByEntitlement } from "@ValenceContracts/schemas/Realtime";
import { createCoalescer } from "@ValenceServer/realtime/createCoalescer";
import type { Coalesced, Schedule } from "@ValenceServer/realtime/createCoalescer";
import type { Entitlements } from "@ValenceServer/realtime/createEntitlements";
import type { JsonValue } from "@ValenceContracts/schemas/JsonValue";
import type { FromServer, RealtimeTopic } from "@ValenceContracts/schemas/Realtime";
import type { GrantedPermission } from "@ValenceContracts/schemas/Permission";

type RealtimeConnection = {
  id: string;
  accountId: string | null;
  profileId: string | null;
  deliver: (message: FromServer) => void;
};

type Reach =
  | { kind: "everyone" }
  | { kind: "accounts"; accountIds: readonly string[] }
  | { kind: "profiles"; profileIds: readonly string[] }
  | { kind: "connections"; connectionIds: readonly string[] };

type RegistryOptions = {
  entitlements: Entitlements;
  now: () => number;
  schedule: Schedule;
  windowMs: number;
};

type RealtimeRegistry = {
  open: (connection: RealtimeConnection) => void;
  close: (connectionId: string) => void;
  subscribe: (
    connectionId: string,
    topics: readonly RealtimeTopic[],
  ) => Promise<{ allowed: RealtimeTopic[]; refused: RealtimeTopic[] }>;
  unsubscribe: (connectionId: string, topics: readonly RealtimeTopic[]) => void;
  identify: (connectionId: string, profileId: string | null) => void;
  publish: (topic: RealtimeTopic, payload: JsonValue, reach: Reach) => void;
  recheck: (accountId: string) => Promise<void>;
  recheckAll: () => Promise<void>;
  topicsOf: (connectionId: string) => RealtimeTopic[];
  holds: (connectionId: string, permission: GrantedPermission) => Promise<boolean>;
  onHeard: (topic: RealtimeTopic, listen: (isHeard: boolean) => void) => () => void;
  count: () => number;
  drain: () => Promise<void>;
  stop: () => void;
};

const COALESCED_TOPICS: ReadonlySet<RealtimeTopic> = new Set([
  "monitor",
  "sessions",
  "downloads",
  "audit",
  "linking",
  "media",
  "requests",
  "profile",
  "announcement",
  "notifications",
  "keeping",
]);

const keyFor = (topic: RealtimeTopic, reach: Reach): string => {
  if (reach.kind === "everyone") {
    return `${topic}|everyone`;
  }

  const ids =
    reach.kind === "accounts"
      ? reach.accountIds
      : reach.kind === "profiles"
        ? reach.profileIds
        : reach.connectionIds;

  return `${topic}|${reach.kind}|${[...ids].sort().join(",")}`;
};

const withinReach = (connection: RealtimeConnection, reach: Reach): boolean => {
  if (reach.kind === "everyone") {
    return true;
  }

  if (reach.kind === "accounts") {
    return connection.accountId !== null && reach.accountIds.includes(connection.accountId);
  }

  if (reach.kind === "connections") {
    return reach.connectionIds.includes(connection.id);
  }

  return connection.profileId !== null && reach.profileIds.includes(connection.profileId);
};

/**
 * Holds every open connection, what each has asked to hear, and who each is acting as, and delivers
 * published events to the connections entitled to them.
 *
 * Entitlement is checked twice on purpose. Once when a topic is asked for, so a client is told
 * plainly that it will never receive something rather than waiting on a feed that is silently never
 * sent; and again for every connection at the moment of delivery, because roles are editable while a
 * socket is held open. Only the second check protects anything — the first is a courtesy.
 *
 * Whoever produces a topic can ask to hear when its first listener arrives and its last one leaves,
 * so a feed that costs something to make is only made while somebody is listening.
 *
 * A publisher never waits for a socket. What only says how things stand now — the monitor, the
 * sessions, the download queue, and the topics a client reads only as "something changed, fetch it
 * again" — gathers into a short window and the latest wins, so a scan changing four thousand items
 * is neither slowed by a stalled client nor able to push four thousand frames at one. Everything
 * else is a message in its own right, a chat line, a job finishing, a log line, a device list, a
 * plugin withdrawn, and is sent, in order, rather than replaced by whatever followed it within the
 * window.
 *
 * @param entitlements - How permissions are read for an account.
 * @param now - The clock, injected so this can be tested without one.
 * @param schedule - How to wait out the gathering window.
 * @param windowMs - How long events gather before being sent.
 * @returns The registry.
 */
const createRealtimeRegistry = ({
  entitlements,
  now,
  schedule,
  windowMs,
}: RegistryOptions): RealtimeRegistry => {
  const connections = new Map<string, RealtimeConnection>();
  const subscriptions = new Map<string, Set<RealtimeTopic>>();
  const reaches = new Map<string, { topic: RealtimeTopic; reach: Reach }>();
  const hearing = new Map<
    RealtimeTopic,
    { isHeard: boolean; listeners: Set<(isHeard: boolean) => void> }
  >();

  const reconsider = () => {
    for (const [topic, watched] of hearing) {
      const isHeard = [...subscriptions.values()].some((topics) => topics.has(topic));

      if (isHeard !== watched.isHeard) {
        watched.isHeard = isHeard;

        for (const listen of watched.listeners) {
          listen(isHeard);
        }
      }
    }
  };

  /**
   * What a connection is entitled to hear.
   *
   * A guest holds a share link and no account, so it holds no permissions either — and rather than
   * ask a permission store about somebody who is not in it, the answer is simply nothing. Every
   * subscription a guest asks for is refused outright regardless; this is what keeps a topic it
   * somehow held from being delivered anyway.
   *
   * @param connection - Whose entitlements to read.
   * @returns The permissions held.
   */
  const heldBy = async (connection: RealtimeConnection): Promise<ReadonlySet<GrantedPermission>> =>
    connection.accountId === null
      ? new Set()
      : await entitlements.of(connection.accountId, connection.profileId);

  const sendTo = (connection: RealtimeConnection, message: FromServer) => {
    try {
      connection.deliver(message);
    } catch {
      connections.delete(connection.id);
      subscriptions.delete(connection.id);
      reconsider();
    }
  };

  const fanOut = async (
    addressed: { topic: RealtimeTopic; reach: Reach } | undefined,
    coalesced: Coalesced,
  ) => {
    if (addressed === undefined) {
      return;
    }

    const message: FromServer = {
      kind: "event",
      topic: addressed.topic,
      atMs: now(),
      folded: coalesced.folded,
      payload: coalesced.payload,
    };

    for (const connection of Array.from(connections.values())) {
      if (!subscriptions.get(connection.id)?.has(addressed.topic)) {
        continue;
      }

      if (!withinReach(connection, addressed.reach)) {
        continue;
      }

      const held = await heldBy(connection);

      if (!mayHearTopic(addressed.topic, held)) {
        subscriptions.get(connection.id)?.delete(addressed.topic);
        reconsider();
        sendTo(connection, { kind: "dropped", topics: [addressed.topic] });

        continue;
      }

      sendTo(connection, message);
    }
  };

  const dropWhatIsNoLongerHeld = async (matches: (connection: RealtimeConnection) => boolean) => {
    for (const connection of Array.from(connections.values())) {
      const already = subscriptions.get(connection.id);

      if (!matches(connection) || already === undefined) {
        continue;
      }

      const held = await heldBy(connection);
      const lost = [...already].filter((topic) => !mayHearTopic(topic, held));

      if (lost.length === 0) {
        continue;
      }

      for (const topic of lost) {
        already.delete(topic);
      }

      reconsider();
      sendTo(connection, { kind: "dropped", topics: lost });
    }
  };

  const inFlight = new Set<Promise<void>>();
  const latest = new Map<string, Promise<void>>();

  const deliver = (
    key: string,
    addressed: { topic: RealtimeTopic; reach: Reach } | undefined,
    coalesced: Coalesced,
  ) => {
    const before = latest.get(key) ?? Promise.resolve();
    const sending: Promise<void> = before
      .catch(() => undefined)
      .then(() => fanOut(addressed, coalesced))
      .finally(() => {
        inFlight.delete(sending);

        if (latest.get(key) === sending) {
          latest.delete(key);
        }
      });

    latest.set(key, sending);
    inFlight.add(sending);
  };

  const coalescer = createCoalescer({
    windowMs,
    schedule,
    flush: (key, coalesced) => {
      const addressed = reaches.get(key);

      reaches.delete(key);
      deliver(key, addressed, coalesced);
    },
  });

  return {
    open: (connection) => {
      connections.set(connection.id, connection);
      subscriptions.set(connection.id, new Set());
    },

    close: (connectionId) => {
      connections.delete(connectionId);
      subscriptions.delete(connectionId);
      reconsider();
    },

    subscribe: async (connectionId, topics) => {
      const connection = connections.get(connectionId);

      if (connection === undefined) {
        return { allowed: [], refused: [...topics] };
      }

      if (connection.accountId === null) {
        sendTo(connection, { kind: "subscribed", topics: [], refused: [...topics] });

        return { allowed: [], refused: [...topics] };
      }

      const held = await entitlements.of(connection.accountId, connection.profileId);
      const split = splitByEntitlement(topics, held);
      const already = subscriptions.get(connectionId) ?? new Set<RealtimeTopic>();

      for (const topic of split.allowed) {
        already.add(topic);
      }

      subscriptions.set(connectionId, already);
      reconsider();
      sendTo(connection, { kind: "subscribed", topics: split.allowed, refused: split.refused });

      return split;
    },

    unsubscribe: (connectionId, topics) => {
      const already = subscriptions.get(connectionId);

      if (already === undefined) {
        return;
      }

      for (const topic of topics) {
        already.delete(topic);
      }

      reconsider();
    },

    identify: (connectionId, profileId) => {
      const connection = connections.get(connectionId);

      if (connection !== undefined) {
        connections.set(connectionId, { ...connection, profileId });
      }
    },

    publish: (topic, payload, reach) => {
      const key = keyFor(topic, reach);

      if (COALESCED_TOPICS.has(topic)) {
        reaches.set(key, { topic, reach });
        coalescer.offer(key, payload);

        return;
      }

      deliver(key, { topic, reach }, { payload, folded: 0 });
    },

    recheck: async (accountId) => {
      entitlements.forget(accountId);

      await dropWhatIsNoLongerHeld((connection) => connection.accountId === accountId);
    },

    recheckAll: async () => {
      entitlements.forgetAll();

      await dropWhatIsNoLongerHeld(() => true);
    },

    topicsOf: (connectionId) => [...(subscriptions.get(connectionId) ?? [])],

    holds: async (connectionId, permission) => {
      const connection = connections.get(connectionId);

      return connection !== undefined && (await heldBy(connection)).has(permission);
    },

    onHeard: (topic, listen) => {
      const watched = hearing.get(topic) ?? {
        isHeard: [...subscriptions.values()].some((topics) => topics.has(topic)),
        listeners: new Set(),
      };

      watched.listeners.add(listen);
      hearing.set(topic, watched);

      return () => {
        watched.listeners.delete(listen);
      };
    },

    count: () => connections.size,

    drain: async () => {
      while (inFlight.size > 0) {
        await Promise.all(inFlight);
      }
    },

    stop: () => {
      coalescer.stop();
      connections.clear();
      subscriptions.clear();
      reaches.clear();
      reconsider();
    },
  };
};

export type { RealtimeRegistry, RealtimeConnection, Reach };

export { createRealtimeRegistry };
