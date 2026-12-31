import { boundedAnswer } from "@ValenceServer/linking/boundedAnswer";
import {
  ExplainResponse,
  StartResponse,
  TrickplayResponse,
} from "@ValenceServer/routes/PlaybackRoute";
import { LINKED_SESSION } from "@ValenceServer/linking/content/LINKED_SESSION";
import { saidOfRefusal } from "@ValenceServer/linking/content/saidOfRefusal";
import { rehomedAddress } from "@ValenceServer/linking/content/rehomedAddress";
import { PeerAsksSchema } from "@ValenceServer/linking/content/PeerAskSchema";
import type { PeerAsk } from "@ValenceServer/linking/content/PeerAskSchema";
import { FEDERATION_PATH } from "@ValenceServer/linking/FEDERATION_PATH";
import { z } from "zod";
import type { PlaybackService } from "@ValenceServer/playback/PlaybackService";
import type { PresencePlaybackHealth } from "@ValenceServer/presence/PresenceService";
import type { LinkedAsker } from "@ValenceServer/linking/content/createLinkedAsker";
import { audioStreamInLanguage } from "@ValenceCore/functions/audioStreamInLanguage";
import type { AudioStream } from "@ValenceContracts/schemas/MediaItem";

type LinkedTitle = { serverId: string; remoteId: string };

const JSON_SENT = { "content-type": "application/json" };

const TicketSchema = z.object({ ticket: z.string().regex(/^[A-Za-z0-9_-]{32,64}$/u) });

/**
 * A session or set of thumbnails started on a linked server, under a name of this server's own:
 * which server it is on and what that server calls it.
 *
 * @param serverId - The linked server.
 * @param remoteId - What it calls the session.
 * @returns The name here.
 */
const linkedNameOf = (serverId: string, remoteId: string) =>
  `${LINKED_SESSION}${serverId}~${remoteId}`;

/**
 * Reads a name made by `linkedNameOf`.
 *
 * @param name - The name here.
 * @returns The server and what it calls the session, or nothing where it is this server's own.
 */
const readLinkedName = (name: string): LinkedTitle | null => {
  if (!name.startsWith(LINKED_SESSION)) {
    return null;
  }

  const [serverId, ...rest] = name.slice(LINKED_SESSION.length).split("~");

  return serverId === undefined || rest.length === 0
    ? null
    : { serverId, remoteId: rest.join("~") };
};

/**
 * Something sent as JSON.
 *
 * @param body - What to send.
 * @returns The request's method, headers and body.
 */
const sendingJson = (body: object) => ({
  method: "POST",
  headers: new Headers(JSON_SENT),
  body: new TextEncoder().encode(JSON.stringify(body)).buffer,
});

/**
 * The parts of a streamed answer a route passes on.
 *
 * @param answered - The answer.
 * @returns Its body, type, range and length.
 */
const streamedOf = (answered: Response & { body: ReadableStream<Uint8Array> }) => ({
  body: answered.body,
  contentType: answered.headers.get("content-type") ?? "application/octet-stream",
  contentRange: answered.headers.get("content-range"),
  contentLength: answered.headers.get("content-length"),
});

/**
 * Whether an answer came back with something to read.
 *
 * @param answered - The answer.
 */
const hasBody = (
  answered: Response | null,
): answered is Response & { body: ReadableStream<Uint8Array> } =>
  answered !== null && answered.ok && answered.body !== null;

/**
 * Playback that plays this server's own titles as it always has, and a title a linked server shares
 * by asking that server: it decides how to play it, transcodes it under its own limits, and sends
 * the manifest, segments, file, thumbnails and frames, which this server passes on as they come. A
 * session started there is known here by a name of this server's own, and every address it hands
 * back is made this server's, so a player only ever talks to the server it is signed in to, and
 * never learns another is there. What the player says of it here, whether it is playing and where it
 * has got, is passed on to that server each time it says so, one at a time.
 *
 * @param local - This server's own playback.
 * @param linkedTitleOf - Which linked server a title is from and what it calls it, or nothing
 *   where it is this server's own.
 * @param asker - How a linked server is asked.
 * @param onAsked - Told what the linked server's admin asked of somebody watching from it — to
 *   pause, to stop, a message — which comes back with a heartbeat, by the device it is playing on.
 * @param directFrom - Where a linked server is reached, where this server's admin chose for its
 *   streams to be fetched from there directly rather than through this server, or nothing.
 * @param audioStreamsOf - A linked title's sound tracks as this server holds them, numbered as its
 *   own server numbers them, so a linked server too old to read a language asked to be heard is
 *   asked for the track in it.
 * @returns The playback.
 */
const createLinkedPlayback = (
  local: PlaybackService,
  linkedTitleOf: (mediaId: string) => Promise<LinkedTitle | null>,
  asker: LinkedAsker,
  onAsked: (deviceId: string, serverId: string, asks: readonly PeerAsk[]) => void = () => undefined,
  directFrom: (serverId: string) => Promise<string | null> = () => Promise.resolve(null),
  audioStreamsOf: (mediaId: string) => Promise<readonly AudioStream[]> = () => Promise.resolve([]),
): PlaybackService => {
  const ticketFor = async (
    serverId: string,
    asked: { sessionId: string } | { mediaId: string },
  ) => {
    const answered = await asker.ask(serverId, "/direct", sendingJson(asked));
    const read =
      answered?.ok === true ? TicketSchema.safeParse(await boundedAnswer(answered).json()) : null;

    return read?.success === true ? read.data.ticket : null;
  };

  const devices = new Map<string, { deviceId: string; mediaId: string }>();
  const playing = new Map<string, string>();
  const sending = new Set<string>();

  /**
   * Tells a linked server a session it started for somebody here is still wanted, whether it is
   * playing and, where the player said, where it has got, and passes on whatever its admin asked of
   * them.
   *
   * @param sessionId - The session, by this server's name for it.
   * @param linked - The server it is on and what that server calls it.
   * @param isPlaying - Whether the picture is moving.
   * @param health - Where the player has got and how the stream is going, where it said.
   * @returns Whether the linked server took it.
   */
  const beat = async (
    sessionId: string,
    linked: LinkedTitle,
    isPlaying: boolean,
    health?: PresencePlaybackHealth,
  ) => {
    const answered = await asker.ask(
      linked.serverId,
      `/api/playback/session/${encodeURIComponent(linked.remoteId)}/heartbeat`,
      sendingJson({ isPlaying, ...(health === undefined ? {} : { health }) }),
    );
    const asked =
      answered?.status === 200
        ? PeerAsksSchema.safeParse(await boundedAnswer(answered).json())
        : null;
    const device = devices.get(sessionId);

    if (asked?.success === true && device !== undefined) {
      onAsked(device.deviceId, linked.serverId, asked.data.asks);

      return true;
    }

    return answered?.ok === true;
  };

  return {
    explain: async (mediaId, profile, requestedQuality, audioLanguage) => {
      const linked = await linkedTitleOf(mediaId);

      if (linked === null) {
        return local.explain(mediaId, profile, requestedQuality, audioLanguage);
      }

      const answered = await asker.ask(
        linked.serverId,
        `/api/playback/${linked.remoteId}/explain`,
        sendingJson({
          deviceProfile: profile,
          ...(requestedQuality === undefined ? {} : { requestedQuality }),
          ...(audioLanguage === undefined ? {} : { audioLanguage }),
        }),
      );
      const read =
        answered?.ok === true
          ? ExplainResponse.safeParse(await boundedAnswer(answered).json())
          : null;

      return read?.success === true ? { ...read.data, plan: { ...read.data.plan, mediaId } } : null;
    },

    start: async (
      mediaId,
      profile,
      startSeconds,
      audioStreamIndex,
      requestedQuality,
      deviceId,
      subtitleStreamIndex,
      isAdaptive,
      converted,
      burnInSubtitleId,
      isCast,
      picksItsOwnSound,
      refusedOrigins = [],
      audioLanguage,
      qualityCeiling,
    ) => {
      const linked = await linkedTitleOf(mediaId);

      if (linked === null) {
        return local.start(
          mediaId,
          profile,
          startSeconds,
          audioStreamIndex,
          requestedQuality,
          deviceId,
          subtitleStreamIndex,
          isAdaptive,
          converted,
          burnInSubtitleId,
          isCast,
          picksItsOwnSound,
          refusedOrigins,
          audioLanguage,
          qualityCeiling,
        );
      }

      const heardIndex =
        audioStreamIndex ??
        (audioLanguage === undefined
          ? undefined
          : audioStreamInLanguage(await audioStreamsOf(mediaId), audioLanguage)?.index);
      const answered = await asker.ask(
        linked.serverId,
        `/api/playback/${linked.remoteId}/session`,
        sendingJson({
          deviceProfile: profile,
          startSeconds: Math.max(0, Math.floor(startSeconds)),
          ...(heardIndex === undefined ? {} : { audioStreamIndex: heardIndex }),
          ...(audioLanguage === undefined ? {} : { audioLanguage }),
          ...(requestedQuality === undefined ? {} : { requestedQuality }),
          ...(subtitleStreamIndex === undefined ? {} : { subtitleStreamIndex }),
          ...(burnInSubtitleId === undefined ? {} : { burnInSubtitleId }),
          ...(converted === undefined ? {} : { converted }),
          ...(isCast === undefined ? {} : { isCast }),
          ...(picksItsOwnSound === undefined ? {} : { picksItsOwnSound }),
        }),
      );

      if (answered === null || !answered.ok) {
        if (answered?.status === 404) {
          return { kind: "notFound" };
        }

        const reason = await saidOfRefusal(answered);

        return answered?.status === 422 || answered?.status === 429
          ? { kind: "unsupported", reason }
          : { kind: "failed", reason, problem: "unknown" };
      }

      const read = StartResponse.safeParse(await boundedAnswer(answered).json());

      if (!read.success) {
        return { kind: "failed", reason: await saidOfRefusal(null), problem: "unknown" };
      }

      const started = read.data;
      const here = linkedNameOf(linked.serverId, started.sessionId);

      playing.set(here, mediaId);

      if (deviceId !== undefined) {
        devices.set(here, { deviceId, mediaId });
      }

      const offered = await directFrom(linked.serverId);
      const direct =
        offered !== null &&
        URL.canParse(offered) &&
        refusedOrigins.includes(new URL(offered).origin)
          ? null
          : offered;
      const ticket =
        direct === null
          ? null
          : await ticketFor(
              linked.serverId,
              started.delivery.kind === "hls"
                ? { sessionId: started.sessionId }
                : { mediaId: linked.remoteId },
            );

      const theirSession = `/api/playback/session/${started.sessionId}/`;
      const directly =
        direct !== null && ticket !== null ? `${direct}${FEDERATION_PATH}/direct/${ticket}/` : null;
      const address =
        started.delivery.kind === "hls"
          ? rehomedAddress(
              started.delivery.manifestUrl,
              theirSession,
              directly ?? `/api/playback/session/${encodeURIComponent(here)}/`,
            )
          : rehomedAddress(
              started.delivery.url,
              `/api/playback/${linked.remoteId}/`,
              directly ?? `/api/playback/${mediaId}/`,
            );

      if (address === null) {
        return { kind: "failed", reason: await saidOfRefusal(null), problem: "unknown" };
      }

      return {
        kind: "started",
        session: {
          ...started,
          plan: { ...started.plan, mediaId },
          sessionId: here,
          delivery:
            started.delivery.kind === "hls"
              ? { kind: "hls", manifestUrl: address, dashUrl: null }
              : { kind: "direct", url: address },
        },
      };
    },

    readSessionFile: async (sessionId, name) => {
      const linked = readLinkedName(sessionId);

      if (linked === null) {
        return local.readSessionFile(sessionId, name);
      }

      const answered = await asker.ask(
        linked.serverId,
        `/api/playback/session/${encodeURIComponent(linked.remoteId)}/${encodeURIComponent(name)}`,
      );

      return hasBody(answered) ? streamedOf(answered) : null;
    },

    fitsLimit: async (mediaId, renditionId, limit) =>
      (await linkedTitleOf(mediaId)) === null
        ? local.fitsLimit(mediaId, renditionId, limit)
        : (limit.maxQuality === null && limit.maxBitrateKbps === null) ||
          [...playing.values()].includes(mediaId),

    readDirectFile: async (mediaId, range, renditionId) => {
      const linked = await linkedTitleOf(mediaId);

      if (linked === null) {
        return local.readDirectFile(mediaId, range, renditionId);
      }

      const headers = new Headers();

      if (range !== null) {
        headers.set("range", range);
      }

      const answered = await asker.ask(
        linked.serverId,
        `/api/playback/${linked.remoteId}/file${renditionId === null || renditionId === undefined ? "" : `?rendition=${encodeURIComponent(renditionId)}`}`,
        { headers },
      );

      return hasBody(answered) ? { ...streamedOf(answered), status: answered.status } : null;
    },

    trickplay: async (mediaId) => {
      const linked = await linkedTitleOf(mediaId);

      if (linked === null) {
        return local.trickplay(mediaId);
      }

      const answered = await asker.ask(
        linked.serverId,
        `/api/playback/${linked.remoteId}/trickplay`,
        { method: "POST" },
      );
      const read =
        answered?.ok === true
          ? TrickplayResponse.safeParse(await boundedAnswer(answered).json())
          : null;

      if (read?.success !== true) {
        return null;
      }

      const here = linkedNameOf(linked.serverId, read.data.id);
      const url = rehomedAddress(
        read.data.url,
        `/api/playback/trickplay/${read.data.id}/`,
        `/api/playback/trickplay/${encodeURIComponent(here)}/`,
      );

      return url === null ? null : { ...read.data, id: here, url };
    },

    readFrame: async (mediaId, seconds, width) => {
      const linked = await linkedTitleOf(mediaId);

      if (linked === null) {
        return local.readFrame(mediaId, seconds, width);
      }

      const answered = await asker.ask(
        linked.serverId,
        `/api/playback/${linked.remoteId}/frame?seconds=${seconds.toString()}&width=${width.toString()}`,
      );

      return answered?.ok === true ? boundedAnswer(answered).arrayBuffer() : null;
    },

    readPreview: async (mediaId, range) => {
      const linked = await linkedTitleOf(mediaId);

      if (linked === null) {
        return local.readPreview(mediaId, range);
      }

      const headers = new Headers();

      if (range !== null) {
        headers.set("range", range);
      }

      const answered = await asker.ask(linked.serverId, `/api/media/${linked.remoteId}/preview`, {
        headers,
      });

      if (answered?.status === 202) {
        return { kind: "pending" };
      }

      return hasBody(answered)
        ? { kind: "ready", file: { ...streamedOf(answered), status: answered.status } }
        : { kind: "absent" };
    },

    readTrickplayFile: async (trickplayId, name) => {
      const linked = readLinkedName(trickplayId);

      if (linked === null) {
        return local.readTrickplayFile(trickplayId, name);
      }

      const answered = await asker.ask(
        linked.serverId,
        `/api/playback/trickplay/${encodeURIComponent(linked.remoteId)}/${encodeURIComponent(name)}`,
      );

      return answered?.ok === true
        ? {
            body: await boundedAnswer(answered).arrayBuffer(),
            contentType: answered.headers.get("content-type") ?? "application/octet-stream",
          }
        : null;
    },

    stop: async (sessionId, deviceId) => {
      const linked = readLinkedName(sessionId);

      if (linked === null) {
        return local.stop(sessionId, deviceId);
      }

      const answered = await asker.ask(
        linked.serverId,
        `/api/playback/session/${encodeURIComponent(linked.remoteId)}`,
        { method: "DELETE" },
      );

      devices.delete(sessionId);
      playing.delete(sessionId);

      return answered?.ok === true;
    },

    heartbeat: async (sessionId, isPlaying) => {
      const linked = readLinkedName(sessionId);

      if (linked === null) {
        return local.heartbeat(sessionId, isPlaying);
      }

      return beat(sessionId, linked, isPlaying);
    },

    relayPresence: (deviceId, mediaId, isPlaying, health) => {
      const sessionId = [...devices]
        .filter(([, device]) => device.deviceId === deviceId && device.mediaId === mediaId)
        .at(-1)?.[0];
      const linked = sessionId === undefined ? null : readLinkedName(sessionId);

      if (sessionId === undefined || linked === null || sending.has(sessionId)) {
        return;
      }

      sending.add(sessionId);
      void beat(sessionId, linked, isPlaying, health)
        .catch(() => false)
        .finally(() => {
          sending.delete(sessionId);
        });
    },
  };
};

export type { LinkedTitle };

export { createLinkedPlayback };
