import { useCallback, useEffect, useRef, useState } from "react";
import { createPartyClient } from "@ValenceClient/party/createPartyClient";
import { whereTheRoomIs } from "@ValenceCore/functions/whereTheRoomIs";
import { whoIsHoldingUp } from "@ValenceCore/functions/whoIsHoldingUp";
import { getRealtimeClient } from "@ValenceClient/realtime/getRealtimeClient";
import { profileLetGo } from "@ValenceClient/profiles/profileLetGo";
import type { PartyClient } from "@ValenceClient/party/createPartyClient";
import type {
  PartyChatLine,
  PartyKind,
  PartyRole,
  SequencedCommand,
  WatchParty,
} from "@ValenceContracts/schemas/WatchParty";
import type { RealtimeClient } from "@ValenceClient/realtime/createRealtimeClient";
import { t } from "@ValenceI18n/t";

const ASK_THE_CLOCK_EVERY_MS = 5000;

const CHAT_KEPT = 200;

const NO_CHAT: readonly PartyChatLine[] = [];

type PasswordWanted = {
  partyId: string;
  wasWrong: boolean;
};

type WatchPartyState = {
  party: WatchParty | null;
  command: SequencedCommand | null;
  refusal: string | null;
  notice: string | null;
  passwordWanted: PasswordWanted | null;
  meConnectionId: string | null;
  startedHere: string | null;
  referenceSeconds: number | null;
  waitingFor: readonly string[];
  jitterMs: number;
  open: (mediaId: string, kind?: PartyKind, isPlaying?: boolean) => void;
  join: (partyId: string, password?: string) => void;
  leave: () => void;
  send: PartyClient["send"];
  report: PartyClient["report"];
  setRole: (connectionId: string, role: PartyRole) => void;
  remove: (connectionId: string) => void;
  ask: (profileId: string) => void;
  setPassword: (password: string | null) => void;
  forgetNotice: () => void;
  stopAsking: () => void;
  loosen: (how: {
    everyoneMaySeek?: boolean;
    everyoneMayPlayPause?: boolean;
    chatIsOn?: boolean;
  }) => void;
  chat: readonly PartyChatLine[];
  write: (text: string) => void;
};

type RoomClock = {
  referenceSeconds: number | null;
  waitingFor: readonly string[];
  jitterMs: number;
};

const NOTHING_HEARD: RoomClock = { referenceSeconds: null, waitingFor: [], jitterMs: 0 };

/**
 * Where the room is, read at the moment the room spoke.
 *
 * The clock is read here rather than while rendering, and it is read when a message arrives rather
 * than a render later: somebody joining a party decides where to start from the first answer they
 * get, and an answer that arrives one render after they have already started is an answer that
 * starts them in the wrong place.
 *
 * @param party - The party as the server last described it.
 * @param command - The last command, which a timekeeper older than it cannot yet speak for.
 * @param meConnectionId - This tab's connection, which is never followed.
 * @param held - The party client, for the offset between this clock and the room's.
 * @returns What to report about the room.
 */
const readRoom = (
  party: WatchParty | null,
  command: SequencedCommand | null,
  meConnectionId: string | null,
  held: PartyClient | null,
): RoomClock => {
  const roomMs = Date.now() + (held?.offsetMs() ?? 0);
  const timekeeper = party?.members.find((member) => member.connectionId === party.timekeeperId);
  const isWorthFollowing =
    timekeeper !== undefined &&
    timekeeper.connectionId !== meConnectionId &&
    timekeeper.isReady &&
    (command === null || timekeeper.reportedAtMs >= command.atMs);

  return {
    referenceSeconds: isWorthFollowing ? whereTheRoomIs(timekeeper, roomMs) : null,
    waitingFor:
      party === null
        ? []
        : whoIsHoldingUp(party.members, party.timekeeperId, roomMs, command?.atMs ?? null).map(
            (member) => member.name,
          ),
    jitterMs: held?.jitterMs() ?? 0,
  };
};

/**
 * Holds this tab's watch party, if it is in one.
 *
 * The party is whatever the server last said it is, never what this tab believes it should be —
 * a client that applied its own commands optimistically would drift out of agreement with everybody
 * else the moment one was refused. A party this tab is not a member of is no party of its own, so
 * an answer to a join that arrives after it has left does not put it back in, and leaving also
 * drops a join still waiting for the socket. A profile let go of leaves its party, so the socket
 * opened for whoever is next does not join them to it. Which party this tab started is kept, so
 * whatever shows the party can open itself on it once, and not on one joined from a link.
 *
 * @param client - The shared socket, injectable for tests.
 * @returns The party and the ways of acting on it.
 */
const useWatchParty = (client: RealtimeClient = getRealtimeClient()): WatchPartyState => {
  const [party, setParty] = useState<WatchParty | null>(null);
  const [command, setCommand] = useState<SequencedCommand | null>(null);
  const [refusal, setRefusal] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [passwordWanted, setPasswordWanted] = useState<PasswordWanted | null>(null);
  const [room, setRoom] = useState<RoomClock>(NOTHING_HEARD);
  const [chat, setChat] = useState<readonly PartyChatLine[]>(NO_CHAT);
  const [meConnectionId, setMeConnectionId] = useState<string | null>(null);
  const [startedHere, setStartedHere] = useState<string | null>(null);
  const isStartingRef = useRef(false);
  const partyRef = useRef<PartyClient | null>(null);
  const inPartyRef = useRef<string | null>(null);
  const waitingToJoinRef = useRef<{ partyId: string; password?: string } | null>(null);
  const toldRef = useRef<{ party: WatchParty | null; command: SequencedCommand | null }>({
    party: null,
    command: null,
  });

  useEffect(() => {
    const held = createPartyClient({
      client,
      watcher: {
        onParty: (told) => {
          const me = client.connectionId();
          setMeConnectionId(me);
          const isIn =
            me === null
              ? told.members.length > 0
              : told.members.some((member) => member.connectionId === me);
          const now = isIn ? told : null;

          if (now === null || !now.chatIsOn || now.id !== toldRef.current.party?.id) {
            setChat(NO_CHAT);
          }

          if (now !== null && isStartingRef.current) {
            isStartingRef.current = false;
            setStartedHere(now.id);
          }

          toldRef.current = { ...toldRef.current, party: now };
          setParty(now);
          setRoom(readRoom(now, toldRef.current.command, client.connectionId(), held));
        },
        onCommand: (told) => {
          toldRef.current = { ...toldRef.current, command: told };
          setCommand(told);
          setRoom(readRoom(toldRef.current.party, told, client.connectionId(), held));
        },
        onChat: (lines) => {
          setChat((had) => {
            const known = new Set(had.map((line) => line.id));

            return [...had, ...lines.filter((line) => !known.has(line.id))].slice(-CHAT_KEPT);
          });
        },
        onNotice: (told) => {
          setNotice(
            t("client.party.useWatchParty.byNameRemovedYouFromTheWatch", { byName: told.byName }),
          );
        },
      },
      schedule: (run, afterMs) => {
        const timer = setTimeout(run, afterMs);

        return () => {
          clearTimeout(timer);
        };
      },
      everyMs: ASK_THE_CLOCK_EVERY_MS,
      now: () => Date.now(),
    });

    partyRef.current = held;

    const waiting = waitingToJoinRef.current;

    if (waiting !== null) {
      waitingToJoinRef.current = null;
      held.join(waiting.partyId, waiting.password);
    }

    const stopRefusals = client.onRefused(setRefusal);

    const stopChallenges = client.onNeedsPassword((partyId, wasWrong) => {
      setPasswordWanted({ partyId, wasWrong });
    });

    return () => {
      held.stop();
      stopRefusals();
      stopChallenges();
      partyRef.current = null;
    };
  }, [client]);

  const hasParty = party !== null;

  useEffect(() => {
    if (!hasParty) {
      return;
    }

    return partyRef.current?.watchClock();
  }, [hasParty]);

  useEffect(() => {
    inPartyRef.current = party?.id ?? null;
  }, [party]);

  useEffect(
    () =>
      client.onResumed(() => {
        const rejoining = inPartyRef.current;

        if (rejoining !== null) {
          partyRef.current?.join(rejoining);
        }
      }),
    [client],
  );

  const open = useCallback((mediaId: string, kind?: PartyKind, isPlaying?: boolean) => {
    isStartingRef.current = true;
    partyRef.current?.open(mediaId, kind, isPlaying);
  }, []);

  const join = useCallback((partyId: string, password?: string) => {
    setPasswordWanted(null);

    if (partyRef.current === null) {
      waitingToJoinRef.current = { partyId, ...(password === undefined ? {} : { password }) };

      return;
    }

    partyRef.current.join(partyId, password);
  }, []);

  const leave = useCallback(() => {
    inPartyRef.current = null;
    waitingToJoinRef.current = null;
    setPasswordWanted(null);
    partyRef.current?.leave();
    setParty(null);
    setCommand(null);
    setChat(NO_CHAT);
  }, []);

  useEffect(
    () =>
      profileLetGo.subscribe(() => {
        if (inPartyRef.current !== null || waitingToJoinRef.current !== null) {
          leave();
        }
      }),
    [leave],
  );

  const send = useCallback<PartyClient["send"]>((next) => {
    partyRef.current?.send(next);
  }, []);

  const report = useCallback<PartyClient["report"]>((where) => {
    partyRef.current?.report(where);
  }, []);

  const setRole = useCallback((connectionId: string, role: PartyRole) => {
    partyRef.current?.setRole(connectionId, role);
  }, []);

  const remove = useCallback((connectionId: string) => {
    partyRef.current?.remove(connectionId);
  }, []);

  const ask = useCallback((profileId: string) => {
    partyRef.current?.ask(profileId);
  }, []);

  const setPassword = useCallback((password: string | null) => {
    partyRef.current?.setPassword(password);
  }, []);

  const forgetNotice = useCallback(() => {
    setNotice(null);
  }, []);

  const stopAsking = useCallback(() => {
    setPasswordWanted(null);
  }, []);

  const loosen = useCallback(
    (how: { everyoneMaySeek?: boolean; everyoneMayPlayPause?: boolean; chatIsOn?: boolean }) => {
      partyRef.current?.loosen(how);
    },
    [],
  );

  const write = useCallback((text: string) => {
    const said = text.trim();

    if (said !== "") {
      partyRef.current?.chat(said);
    }
  }, []);

  return {
    party,
    command,
    refusal,
    notice,
    passwordWanted,
    meConnectionId,
    startedHere,
    referenceSeconds: room.referenceSeconds,
    waitingFor: room.waitingFor,
    jitterMs: room.jitterMs,
    open,
    join,
    leave,
    send,
    report,
    setRole,
    remove,
    ask,
    setPassword,
    forgetNotice,
    stopAsking,
    loosen,
    chat,
    write,
  };
};

export type { WatchPartyState };

export { useWatchParty };
