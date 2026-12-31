import type { ClientKind } from "@ValenceContracts/schemas/ClientKind";
import { FromClientSchema } from "@ValenceContracts/schemas/Realtime";
import { JsonValueSchema } from "@ValenceContracts/schemas/JsonValue";
import type { FromClient, FromServer } from "@ValenceContracts/schemas/Realtime";
import type { JsonValue } from "@ValenceContracts/schemas/JsonValue";
import { handlePartyMessage, tellEveryone } from "@ValenceServer/parties/handlePartyMessage";
import type { RealtimeRegistry } from "@ValenceServer/realtime/createRealtimeRegistry";
import type { PartyBinding } from "@ValenceServer/parties/handlePartyMessage";
import type { PresenceControlEvent } from "@ValenceServer/presence/PresenceService";
import type { LinkPerson } from "@ValenceServer/linking/LinkPerson";
import { t } from "@ValenceI18n/t";
import type { DeviceIdentity } from "@ValenceContracts/schemas/DeviceIdentity";
import { identifyDevice } from "@ValenceCore/functions/identifyDevice";
import { nameTheClient } from "@ValenceCore/functions/nameTheClient";
import { nameTheDevice } from "@ValenceCore/functions/nameTheDevice";
import type { SeenDevice } from "@ValenceServer/devices/DeviceNotes";

type RealtimeSocket = {
  send: (raw: string) => void;
};

type Who = {
  accountId: string | null;
  profileId: string | null;
  guestOf?: string | null;
  viaShare?: string | null;
  address?: string | null;
  sessionId?: string | null;
  userAgent?: string | null;
  brands?: readonly string[];
};

const SILENT_FOR_MS = 50_000;

type RealtimeSession = {
  id: string;
  receive: (raw: string) => Promise<void>;
  ping: () => boolean;
  close: () => void;
};

type PresenceBinding = {
  connect: (arrival: {
    clientId: string;
    socketId: string;
    accountId: string | null;
    profileId: string | null;
    profileName: string | null;
    guestOf: string | null;
    viaShare: string | null;
    deviceLabel: string;
    clientLabel: string;
    clientKind: ClientKind | null;
    address: string | null;
    sessionId: string | null;
    deviceId: string | null;
    identity: DeviceIdentity;
    renamed: string | null;
    userAgent: string | null;
    send: (event: PresenceControl) => void;
  }) => void;
  disconnect: (clientId: string, socketId: string) => void;
  nameOf: (accountId: string, profileId: string | null) => Promise<string | null>;
  renamedDevice?: (accountId: string, deviceId: string) => Promise<string | null>;
  noteDevice?: (sessionId: string, seen: SeenDevice) => void;
  noteActive?: (sessionId: string, at: Date) => void;
};

type HandlerOptions = {
  registry: RealtimeRegistry;
  newId: () => string;
  now: () => number;
  presence?: PresenceBinding;
  party?: PartyBinding;
  relay?: {
    takes: (connectionId: string, message: FromClient) => boolean;
    say: (
      connectionId: string,
      person: LinkPerson | null,
      write: (message: FromServer) => void,
      message: FromClient,
    ) => Promise<void>;
    forget: (connectionId: string) => void;
  };
};

type PresenceControl = PresenceControlEvent;

type RealtimeHandler = {
  open: (who: Who, socket: RealtimeSocket) => RealtimeSession;
};

const asPayload = (event: PresenceControl): JsonValue => {
  if (event.kind === "resumed") {
    return { kind: "resumed" };
  }

  if (event.kind === "message") {
    return { kind: "message", text: event.text };
  }

  if (event.kind === "book") {
    return { kind: "book", command: event.command };
  }

  if (event.kind === "music" || event.kind === "video") {
    return {
      kind: event.kind,
      command: event.command,
      fromClientId: event.fromClientId,
      fromLabel: event.fromLabel,
    };
  }

  return { kind: event.kind, reason: event.reason };
};

const UNNAMED = t("common.somebody");

const readMessage = (raw: string) => {
  try {
    return FromClientSchema.safeParse(JsonValueSchema.parse(JSON.parse(raw)));
  } catch {
    return { success: false } as const;
  }
};

/**
 * Turns a socket into a registered connection and answers what a client sends over it.
 *
 * Everything arriving from a client is parsed before it is believed, and anything unreadable is
 * dropped rather than closing the connection — a tab on an older build sending a message this server
 * does not know should lose that one message, not its whole feed.
 *
 * The socket itself is reduced to sending a string, so the parts worth testing can be tested without
 * one.
 *
 * A tab that says which client it is becomes that tab's presence connection, so the thing the server
 * watches for a tab going away is the socket itself rather than a second stream that has to be kept
 * in step with it.
 *
 * A connection that has said nothing, not even an answer to a ping, for a couple of heartbeats is
 * gone, whatever the socket thinks: a phone that walks out of its Wi-Fi sends no close, and it went
 * on counting against its account's streams for a quarter of an hour. Its ping says so, so the
 * socket can be closed.
 *
 * @param registry - Where connections and subscriptions are held.
 * @param newId - How a connection identifier is minted.
 * @param now - The clock, for stamping what is sent.
 * @param presence - How a tab is registered as present, where presence is being tracked.
 * @returns The handler.
 */
const createRealtimeHandler = ({
  registry,
  newId,
  now,
  presence,
  party,
  relay,
}: HandlerOptions): RealtimeHandler => ({
  open: (who, socket) => {
    const id = newId();
    let claimed: string | null = null;
    let isClosed = false;
    let myName: string | null = null;
    let chosenProfileId = who.profileId;

    const nameFor = async (): Promise<string> => {
      if (myName !== null) {
        return myName;
      }

      myName =
        who.accountId === null
          ? (who.guestOf ?? null)
          : ((await presence?.nameOf(who.accountId, chosenProfileId)) ?? null);

      return myName ?? UNNAMED;
    };

    const write = (message: FromServer) => {
      socket.send(JSON.stringify(message));
    };

    registry.open({
      id,
      accountId: who.accountId,
      profileId: who.profileId,
      deliver: write,
    });

    write({ kind: "welcome", connectionId: id, topics: [] });

    let lastHeardAtMs = now();

    return {
      id,

      receive: async (raw) => {
        lastHeardAtMs = now();

        const read = readMessage(raw);

        if (!read.success) {
          return;
        }

        if (read.data.kind === "subscribe") {
          await registry.subscribe(id, read.data.topics);

          return;
        }

        if (read.data.kind === "unsubscribe") {
          registry.unsubscribe(id, read.data.topics);

          return;
        }

        if (read.data.kind === "clockAsk") {
          write({ kind: "clockTell", sentAtMs: read.data.sentAtMs, serverAtMs: now() });

          return;
        }

        if (read.data.kind.startsWith("party")) {
          if (read.data.kind !== "partyLeave" && !(await registry.holds(id, "sharing.party"))) {
            return;
          }

          if (relay !== undefined && who.accountId !== null && relay.takes(id, read.data)) {
            await relay.say(
              id,
              chosenProfileId === null
                ? null
                : { profileId: chosenProfileId, name: await nameFor() },
              write,
              read.data,
            );

            return;
          }

          if (party !== undefined && who.accountId !== null) {
            handlePartyMessage(
              read.data,
              {
                connectionId: id,
                accountId: who.accountId,
                profileId: chosenProfileId,
                name: await nameFor(),
              },
              write,
              party,
              now,
            );
          }

          return;
        }

        if (read.data.kind !== "identify") {
          return;
        }

        const { clientId, clientKind, deviceLabel, device: hints = {} } = read.data;

        const profileId = who.profileId;

        registry.identify(id, profileId);

        if (profileId !== chosenProfileId) {
          chosenProfileId = profileId;
          myName = null;
        }

        if (presence === undefined || clientId === undefined) {
          return;
        }

        const named =
          who.accountId === null ? null : await presence.nameOf(who.accountId, profileId);

        myName = named ?? myName;

        const asked = {
          userAgent: who.userAgent,
          brands: who.brands ?? [],
          kind: clientKind ?? null,
        };
        const saidNothing = Object.keys(hints).length === 0;
        const described = identifyDevice({ ...asked, hints });
        const isAnOlderApp = clientKind === "phone" || clientKind === "tv";
        const isOlderAndUnnamed =
          saidNothing &&
          deviceLabel !== undefined &&
          (isAnOlderApp ||
            (described.system === null && described.form === null && described.maker === null));
        const identity = isOlderAndUnnamed
          ? identifyDevice({ ...asked, hints: { name: deviceLabel } })
          : described;
        const sessionId = who.sessionId ?? null;
        const deviceId = hints.id ?? null;
        const deviceKey = deviceId ?? sessionId;
        const renamed =
          who.accountId === null || deviceKey === null
            ? null
            : ((await presence.renamedDevice?.(who.accountId, deviceKey)) ?? null);

        if (sessionId !== null && saidNothing) {
          presence.noteActive?.(sessionId, new Date(now()));
        } else if (sessionId !== null) {
          presence.noteDevice?.(sessionId, { deviceId, identity, at: new Date(now()) });
        }

        if (isClosed) {
          return;
        }

        presence.connect({
          clientId,
          socketId: id,
          accountId: who.accountId,
          profileId,
          profileName: named,
          guestOf: who.guestOf ?? null,
          viaShare: who.viaShare ?? null,
          deviceLabel: nameTheDevice(identity, renamed).message,
          clientLabel: nameTheClient(identity).message,
          clientKind: clientKind ?? null,
          address: who.address ?? null,
          sessionId,
          deviceId: deviceKey,
          identity,
          renamed,
          userAgent: who.userAgent ?? null,
          send: (event) => {
            write({
              kind: "event",
              topic: "presence",
              atMs: now(),
              folded: 0,
              payload: asPayload(event),
            });
          },
        });

        claimed = clientId;
      },

      ping: () => {
        if (now() - lastHeardAtMs > SILENT_FOR_MS) {
          return false;
        }

        write({ kind: "ping" });

        return true;
      },

      close: () => {
        isClosed = true;

        if (claimed !== null) {
          presence?.disconnect(claimed, id);
        }

        if (claimed !== null && who.sessionId !== undefined && who.sessionId !== null) {
          presence?.noteActive?.(who.sessionId, new Date(now()));
        }

        if (party !== undefined) {
          tellEveryone(party, party.registry.leave(id));
        }

        relay?.forget(id);
        registry.close(id);
      },
    };
  },
});

export type { RealtimeHandler, RealtimeSession, RealtimeSocket, PresenceBinding, PresenceControl };

export { createRealtimeHandler };
