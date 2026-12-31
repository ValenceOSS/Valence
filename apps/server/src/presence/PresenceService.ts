import type { ClientKind } from "@ValenceContracts/schemas/ClientKind";
import type { DeviceIdentity } from "@ValenceContracts/schemas/DeviceIdentity";
import { nameTheDevice } from "@ValenceCore/functions/nameTheDevice";
import { describePlaybackMode } from "@ValenceContracts/functions/describePlaybackMode";
import type { PlaybackMode } from "@ValenceContracts/functions/describePlaybackMode";
import type { PlaybackPlan } from "@ValenceContracts/schemas/PlaybackPlan";
import type { TranscodeReuse } from "@ValenceContracts/schemas/TranscodeReuse";
import type { PlaybackHardware } from "@ValenceContracts/schemas/PlaybackHardware";
import type { MusicCommand } from "@ValenceContracts/schemas/MusicRemote";
import type { VideoCommand } from "@ValenceContracts/schemas/VideoRemote";
import type { BookCommand } from "@ValenceContracts/schemas/BookRemote";
import { settleBuffer } from "@ValenceServer/presence/settleBuffer";

type PresencePlayback = {
  mediaId: string;
  mediaTitle: string;
  seriesTitle: string | null;
  seasonNumber: number | null;
  episodeNumber: number | null;
  hasPoster: boolean;
  hasBackdrop: boolean;
  mode: "direct" | "transcode";
  plan: PlaybackPlan;
  reuse: TranscodeReuse | null;
  transcoderSessionId: string | null;
  hardware: PlaybackHardware | null;
  isPlaying: boolean;
  pausedByAdmin: boolean;
  startedAt: number;
  health: PresencePlaybackHealth | null;
};

type PresencePlaybackHealth = {
  positionSeconds: number;
  durationSeconds: number;
  bufferedAheadSeconds: number;
  presentedWidth: number;
  presentedHeight: number;
};

type PresenceSession = {
  clientId: string;
  accountId: string | null;
  profileId: string | null;
  profileName: string | null;
  guestOf: string | null;
  viaShare: string | null;
  fromServer: string | null;
  deviceLabel: string;
  clientLabel: string | null;
  clientKind: ClientKind | null;
  address: string | null;
  sessionId: string | null;
  deviceId: string | null;
  identity: DeviceIdentity | null;
  renamed: string | null;
  userAgent: string | null;
};

type PresenceEntry = PresenceSession & {
  connectedAt: number;
  playback: PresencePlayback | null;
};

type PresenceViewing = {
  accountId: string | null;
  profileId: string | null;
  profileName: string | null;
  fromServer: string | null;
  deviceLabel: string;
  clientLabel: string | null;
  clientKind: ClientKind;
  mediaId: string;
  mode: PlaybackMode;
  positionSeconds: number | null;
  durationSeconds: number | null;
};

type PresenceControlEvent =
  | { kind: "stopped"; reason: string }
  | { kind: "paused"; reason: string }
  | { kind: "resumed" }
  | { kind: "message"; text: string }
  | { kind: "music"; command: MusicCommand; fromClientId: string; fromLabel: string }
  | { kind: "video"; command: VideoCommand; fromClientId: string; fromLabel: string }
  | { kind: "book"; command: BookCommand };

type PresenceStartPlaybackInput = Omit<
  PresencePlayback,
  "isPlaying" | "pausedByAdmin" | "startedAt" | "health" | "hardware"
> & { hardware?: PlaybackHardware | null };

type PresenceWatchers = {
  onPlaybackStarted?: (viewing: PresenceViewing) => void;
  onPlaybackStopped?: (viewing: PresenceViewing) => void;
  onPlaybackPaused?: (viewing: PresenceViewing) => void;
  onPlaybackResumed?: (viewing: PresenceViewing) => void;
  onPlaybackProgress?: (viewing: PresenceViewing) => void;
  onSessionOpened?: (session: PresenceSession) => void;
  onSessionClosed?: (clientId: string) => void;
};

type PresenceArrival = {
  clientId: string;
  socketId: string;
  accountId?: string | null;
  profileId: string | null;
  profileName: string | null;
  guestOf?: string | null;
  viaShare?: string | null;
  fromServer?: string | null;
  deviceLabel: string;
  clientLabel?: string | null;
  clientKind?: ClientKind | null;
  address?: string | null;
  sessionId?: string | null;
  deviceId?: string | null;
  identity?: DeviceIdentity | null;
  renamed?: string | null;
  userAgent?: string | null;
  send: (event: PresenceControlEvent) => void;
};

type PresenceService = {
  connect: (arrival: PresenceArrival) => boolean;
  disconnect: (clientId: string, socketId: string) => void;
  ownerOf: (clientId: string) => string | null;
  isHeldBy: (clientId: string, socketId: string) => boolean;
  shareOf: (clientId: string) => string | null;
  startPlayback: (clientId: string, playback: PresenceStartPlaybackInput) => void;
  stopPlayback: (clientId: string) => void;
  heartbeatPlayback: (
    clientId: string,
    isPlaying: boolean,
    health?: PresencePlaybackHealth,
  ) => void;
  list: () => PresenceEntry[];
  healthAgeOf: (clientId: string) => number | null;
  renameDevice: (accountId: string, deviceId: string, renamed: string | null) => void;
  watch: (listener: () => void) => () => void;
  pause: (clientId: string, reason: string) => boolean;
  message: (clientId: string, text: string) => boolean;
  resume: (clientId: string) => boolean;
  stop: (clientId: string, reason: string) => boolean;
  tell: (clientId: string, event: PresenceControlEvent) => boolean;
};

type Connection = {
  entry: PresenceEntry;
  socketId: string;
  send: (event: PresenceControlEvent) => void;
};

const PROGRESS_EVERY_MS = 60_000;

/**
 * Who has the app open, held in memory rather than in Postgres. Presence is true only while a
 * connection is open, so it has nothing to survive a restart for — a server that has just come back
 * has no connections, and that is the honest answer.
 *
 * Whoever watches is told as a viewing starts, pauses, carries on and stops, and how far it has got
 * at most once a minute while it plays.
 *
 * @param watchers - Who to tell as viewings change and sessions open and close.
 * @param now - The clock, in milliseconds.
 * @returns The service.
 */
const createPresenceService = (
  watchers: PresenceWatchers = {},
  now: () => number = Date.now,
): PresenceService => {
  const connections = new Map<string, Connection>();
  const listeners = new Set<() => void>();
  const progressedAt = new Map<string, number>();
  const healthHeardAt = new Map<string, number>();
  const startedAfresh = new Set<string>();

  const announce = () => {
    for (const listener of listeners) {
      listener();
    }
  };

  /**
   * Describes what one connection is watching, for whoever is being told about viewings.
   *
   * @param entry - The connection.
   * @param playback - What it is playing.
   * @returns The viewing.
   */
  const viewing = (entry: PresenceEntry, playback: PresencePlayback): PresenceViewing => ({
    accountId: entry.accountId,
    profileId: entry.profileId,
    profileName: entry.profileName,
    fromServer: entry.fromServer,
    deviceLabel: entry.deviceLabel,
    clientLabel: entry.clientLabel,
    clientKind: entry.clientKind ?? "browser",
    mediaId: playback.mediaId,
    mode: describePlaybackMode(playback.plan),
    positionSeconds: playback.health?.positionSeconds ?? null,
    durationSeconds: playback.health?.durationSeconds ?? null,
  });

  /**
   * Ends whatever a connection was playing and says so once.
   *
   * Every way a viewing can end comes through here — the client saying so, an administrator stopping
   * it, and the socket simply closing. A viewing reported as started and never as stopped is worse
   * than one never reported at all, so there is one place that clears it rather than three.
   *
   * @param connection - Whose playback to end.
   */
  const endPlayback = (connection: Connection) => {
    const playback = connection.entry.playback;

    if (playback === null) {
      return;
    }

    connection.entry.playback = null;
    progressedAt.delete(connection.entry.clientId);
    healthHeardAt.delete(connection.entry.clientId);
    startedAfresh.delete(connection.entry.clientId);
    watchers.onPlaybackStopped?.(viewing(connection.entry, playback));
  };

  return {
    connect: ({
      clientId,
      socketId,
      accountId = null,
      profileId,
      profileName,
      guestOf = null,
      viaShare = null,
      fromServer = null,
      deviceLabel,
      clientLabel = null,
      clientKind = null,
      address = null,
      sessionId = null,
      deviceId = null,
      identity = null,
      renamed = null,
      userAgent = null,
      send,
    }) => {
      const already = connections.get(clientId);
      const isTheSamePerson = already !== undefined && already.entry.accountId === accountId;

      if (already !== undefined && !isTheSamePerson && already.socketId !== socketId) {
        return false;
      }

      if (already !== undefined && !isTheSamePerson) {
        endPlayback(already);
      }

      const session: PresenceSession = {
        clientId,
        accountId,
        profileId,
        profileName,
        guestOf,
        viaShare,
        fromServer,
        deviceLabel,
        clientLabel,
        clientKind,
        address,
        sessionId,
        deviceId,
        identity,
        renamed,
        userAgent,
      };

      connections.set(clientId, {
        socketId,
        entry: {
          ...session,
          connectedAt: isTheSamePerson ? already.entry.connectedAt : Date.now(),
          playback: isTheSamePerson ? already.entry.playback : null,
        },
        send,
      });

      watchers.onSessionOpened?.(session);
      announce();

      return true;
    },

    ownerOf: (clientId) => connections.get(clientId)?.entry.accountId ?? null,

    isHeldBy: (clientId, socketId) => connections.get(clientId)?.socketId === socketId,

    shareOf: (clientId) => connections.get(clientId)?.entry.viaShare ?? null,

    disconnect: (clientId, socketId) => {
      const connection = connections.get(clientId);

      if (connection === undefined || connection.socketId !== socketId) {
        return;
      }

      endPlayback(connection);
      connections.delete(clientId);
      watchers.onSessionClosed?.(clientId);
      announce();
    },

    startPlayback: (clientId, playback) => {
      const connection = connections.get(clientId);

      if (connection === undefined) {
        return;
      }

      const already = connection.entry.playback;
      const isTheSameViewing = already !== null && already.mediaId === playback.mediaId;

      if (already !== null && !isTheSameViewing) {
        endPlayback(connection);
      }

      const started = {
        ...playback,
        hardware: playback.hardware ?? null,
        isPlaying: true,
        pausedByAdmin: false,
        startedAt: isTheSameViewing ? already.startedAt : Date.now(),
        health: isTheSameViewing ? already.health : null,
      };

      connection.entry.playback = started;
      startedAfresh.add(clientId);

      if (!isTheSameViewing) {
        progressedAt.set(clientId, now());
        watchers.onPlaybackStarted?.(viewing(connection.entry, started));
      } else if (!already.isPlaying) {
        progressedAt.set(clientId, now());
        watchers.onPlaybackResumed?.(viewing(connection.entry, started));
      }

      announce();
    },

    stopPlayback: (clientId) => {
      const connection = connections.get(clientId);

      if (connection !== undefined) {
        endPlayback(connection);
        announce();
      }
    },

    heartbeatPlayback: (clientId, isPlaying, health) => {
      const connection = connections.get(clientId);
      const playback = connection?.entry.playback;

      if (connection === undefined || playback === null || playback === undefined) {
        return;
      }

      const saying = () =>
        [
          playback.isPlaying,
          playback.health?.positionSeconds,
          playback.health?.bufferedAheadSeconds,
        ].join(":");
      const wasSaying = saying();
      const wasPlaying = playback.isPlaying;
      const at = now();
      const isDue = isPlaying && at - (progressedAt.get(clientId) ?? at) >= PROGRESS_EVERY_MS;

      playback.isPlaying = isPlaying;

      if (wasPlaying !== isPlaying) {
        startedAfresh.add(clientId);
      }

      if (health !== undefined) {
        const isPlayingOn = isPlaying && !startedAfresh.has(clientId);

        playback.health = settleBuffer(
          isPlayingOn ? playback.health : null,
          health,
          at - (healthHeardAt.get(clientId) ?? at),
        );
        healthHeardAt.set(clientId, at);
        startedAfresh.delete(clientId);
      }

      if (isDue || wasPlaying !== isPlaying) {
        progressedAt.set(clientId, at);
      }

      if (wasPlaying && !isPlaying) {
        watchers.onPlaybackPaused?.(viewing(connection.entry, playback));
      } else if (!wasPlaying && isPlaying) {
        watchers.onPlaybackResumed?.(viewing(connection.entry, playback));
      } else if (isDue) {
        watchers.onPlaybackProgress?.(viewing(connection.entry, playback));
      }

      if (wasSaying !== saying()) {
        announce();
      }
    },

    list: () => Array.from(connections.values(), (connection) => connection.entry),

    healthAgeOf: (clientId) => {
      const heardAt = healthHeardAt.get(clientId);

      return heardAt === undefined ? null : Math.max(0, now() - heardAt);
    },

    renameDevice: (accountId, deviceId, renamed) => {
      const named = [...connections.values()].filter(
        ({ entry }) => entry.accountId === accountId && entry.deviceId === deviceId,
      );

      for (const connection of named) {
        const { identity } = connection.entry;

        connection.entry = {
          ...connection.entry,
          renamed,
          deviceLabel:
            identity === null
              ? connection.entry.deviceLabel
              : nameTheDevice(identity, renamed).message,
        };

        const { connectedAt: _connectedAt, playback: _playback, ...session } = connection.entry;

        watchers.onSessionOpened?.(session);
      }

      if (named.length > 0) {
        announce();
      }
    },

    watch: (listener) => {
      listeners.add(listener);

      return () => {
        listeners.delete(listener);
      };
    },

    tell: (clientId, event) => {
      const connection = connections.get(clientId);

      if (connection === undefined) {
        return false;
      }

      connection.send(event);

      return true;
    },

    message: (clientId, text) => {
      const connection = connections.get(clientId);

      if (connection === undefined) {
        return false;
      }

      connection.send({ kind: "message", text });

      return true;
    },

    pause: (clientId, reason) => {
      const connection = connections.get(clientId);

      if (connection === undefined || connection.entry.playback === null) {
        return false;
      }

      const { playback } = connection.entry;
      const wasPlaying = playback.isPlaying;

      playback.isPlaying = false;
      playback.pausedByAdmin = true;
      startedAfresh.add(clientId);

      if (wasPlaying) {
        progressedAt.set(clientId, now());
        watchers.onPlaybackPaused?.(viewing(connection.entry, playback));
      }

      connection.send({ kind: "paused", reason });
      announce();

      return true;
    },

    resume: (clientId) => {
      const connection = connections.get(clientId);

      if (connection === undefined) {
        return false;
      }

      const { playback } = connection.entry;

      if (playback !== null) {
        const wasPlaying = playback.isPlaying;

        playback.pausedByAdmin = false;
        playback.isPlaying = true;
        startedAfresh.add(clientId);

        if (!wasPlaying) {
          progressedAt.set(clientId, now());
          watchers.onPlaybackResumed?.(viewing(connection.entry, playback));
        }
      }

      connection.send({ kind: "resumed" });
      announce();

      return true;
    },

    stop: (clientId, reason) => {
      const connection = connections.get(clientId);

      if (connection === undefined) {
        return false;
      }

      endPlayback(connection);
      connection.send({ kind: "stopped", reason });
      announce();

      return true;
    },
  };
};

export type {
  PresenceArrival,
  PresencePlaybackHealth,
  PresenceControlEvent,
  PresenceEntry,
  PresenceService,
  PresenceSession,
  PresenceViewing,
  PresenceWatchers,
};

export { createPresenceService };
