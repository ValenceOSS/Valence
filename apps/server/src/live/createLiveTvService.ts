import { guideOffsetOf } from "@ValenceServer/live/guideOffsetOf";
import { guideOffsetKeyOf } from "@ValenceServer/live/guideOffsetKeyOf";
import { addToGroup } from "@ValenceCore/functions/addToGroup";
import { randomUUID } from "node:crypto";
import {
  LiveAddressSchema,
  MOST_PLAYLIST_BYTES,
  PageAddressSchema,
} from "@ValenceContracts/schemas/LiveTv";
import { checkChannel } from "@ValenceServer/live/checkChannel";
import { isLocalWebAddress } from "@ValenceServer/live/isLocalWebAddress";
import type { Resolve } from "@ValenceServer/live/isPublicWebAddress";
import { checkEmbed } from "@ValenceServer/live/checkEmbed";
import { toMessage } from "@ValenceI18n/toMessage";
import type { Message } from "@ValenceI18n/MessageSchema";
import { isHlsPlaylist } from "@ValenceServer/live/isHlsPlaylist";
import { liveChannelIdOf } from "@ValenceServer/live/liveChannelIdOf";
import { likelyRegionOf } from "@ValenceServer/live/likelyRegionOf";
import { matchGuideIds } from "@ValenceServer/live/matchGuideIds";
import { parseM3u } from "@ValenceServer/live/parseM3u";
import { parseXmltv } from "@ValenceServer/live/parseXmltv";
import { readRemoteText } from "@ValenceServer/live/readRemoteText";
import { readTunerLineup } from "@ValenceServer/live/readTunerLineup";
import { readXtreamAccount } from "@ValenceServer/live/readXtreamAccount";
import { readXtreamLineup } from "@ValenceServer/live/readXtreamLineup";
import { readXtreamRecordings } from "@ValenceServer/live/readXtreamRecordings";
import { xtreamClockOf } from "@ValenceServer/live/xtreamClockOf";
import { xtreamApiAddressOf } from "@ValenceServer/live/xtreamApiAddressOf";
import { xtreamCategoriesOf } from "@ValenceServer/live/xtreamCategoriesOf";
import { xtreamChannelKeyOf } from "@ValenceServer/live/xtreamChannelKeyOf";
import { xtreamChannelsOf } from "@ValenceServer/live/xtreamChannelsOf";
import { xtreamServerOf } from "@ValenceServer/live/xtreamServerOf";
import { xtreamRecordingAddressOf } from "@ValenceServer/live/xtreamRecordingAddressOf";
import { UPLOADED_LOGO } from "@ValenceServer/live/UPLOADED_LOGO";
import type {
  LiveHealth,
  LiveSource,
  XtreamAccount,
  XtreamCategories,
  XtreamLogin,
} from "@ValenceContracts/schemas/LiveTv";
import type { LiveRoutes } from "@ValenceServer/live/createLiveRoutes";
import type { LiveTvService } from "@ValenceServer/live/LiveTvService";
import type {
  LiveTvStore,
  StoredLiveChannel,
  StoredLiveSource,
} from "@ValenceServer/live/LiveTvStore";
import type { ParsedChannel } from "@ValenceServer/live/ParsedChannel";
import type { XtreamSettings } from "@ValenceServer/live/XtreamSettings";

const MOST_GUIDE_BYTES = 300 * 1024 * 1024;

const CHECKS_AT_ONCE = 16;

const MINUTE_MS = 60 * 1000;

const HOUR_MS = 60 * MINUTE_MS;

const DAY_MS = 24 * HOUR_MS;

const MOST_RECORDING_MINUTES = 12 * 60;

const GUIDE_KEEPS_BEHIND_MS = 6 * HOUR_MS;

const GUIDE_KEEPS_AHEAD_MS = 8 * 24 * HOUR_MS;

type LiveTvServiceOptions = {
  store: LiveTvStore;
  routes?: LiveRoutes;
  now?: () => Date;
  fetcher?: typeof fetch;
  userAgent?: string | null;
  resolve?: Resolve;
  warn?: (message: string) => void;
};

/**
 * A source as an admin sees it: never the playlist an admin uploaded, which can be large and is
 * theirs already.
 *
 * @param source - The source as stored.
 * @returns The source as shown.
 */
const shownOf = (source: StoredLiveSource): LiveSource => ({
  id: source.id,
  name: source.name,
  kind: source.kind,
  address: source.address,
  guideUrl: source.guideUrl,
  logoUrl: source.logoUrl?.startsWith(UPLOADED_LOGO) === true ? null : source.logoUrl,
  hasPicture: source.logoUrl?.startsWith(UPLOADED_LOGO) === true,
  channelCount: source.channelCount,
  refreshedAt: source.refreshedAt?.toISOString() ?? null,
  problem: source.problem,
  username: source.xtream?.username ?? null,
  categoryIds: source.xtream?.categoryIds ?? null,
  account: source.xtream?.account ?? null,
  userAgent: source.xtream?.userAgent ?? null,
  streamFormat: source.xtream === null ? null : (source.xtream.streamFormat ?? "ts"),
});

/**
 * The server and account an Xtream source signs in with, or nothing where it has none.
 *
 * @param source - The source.
 * @returns The login.
 */
const loginOf = (source: StoredLiveSource): XtreamLogin | null =>
  source.address === null || source.xtream === null
    ? null
    : {
        address: source.address,
        username: source.xtream.username,
        password: source.xtream.password,
      };

/**
 * Live TV: the sources an admin adds — one stream, a playlist by address or uploaded, a tuner on
 * the network, or a web page whose own player is shown in a frame — read into numbered channels in the order each lists them, with what is on each from
 * the guide a source names or comes with, and which channels each profile keeps as favourites.
 *
 * A source that cannot be read keeps the channels it had, and says why, so a provider that is down
 * for an hour does not empty the guide, and one whose reading fails part of the way through says so
 * rather than standing empty with nothing said. A playlist address that turns out to be one HLS stream
 * rather than a list of channels is taken as one channel, since that is what it is.
 *
 * @param options - The store, the clock, how requests are sent, what Valence calls itself to
 *   providers, and where to warn.
 * @returns The service.
 */
const createLiveTvService = ({
  store,
  routes,
  now = () => new Date(),
  fetcher = fetch,
  userAgent: ourUserAgent = null,
  resolve,
  warn = () => undefined,
}: LiveTvServiceOptions): LiveTvService => {
  const heldToThePublic = new Map<string, boolean>();

  const oneChannel = (source: StoredLiveSource, streamUrl: string): ParsedChannel[] => [
    {
      number: null,
      name: source.name,
      group: null,
      logoUrl: source.logoUrl,
      guideId: null,
      streamUrl,
      userAgent: null,
      referrer: null,
    },
  ];

  const readPlaylist = (
    source: StoredLiveSource,
    text: string | null,
    streamUrl: string | null,
  ): { channels: ParsedChannel[]; guideUrl: string | null } | Message => {
    if (text === null) {
      return toMessage("server.live.thePlaylistCouldNotBeRead");
    }

    if (isHlsPlaylist(text) && streamUrl !== null) {
      return { channels: oneChannel(source, streamUrl), guideUrl: null };
    }

    const parsed = parseM3u(text);

    return parsed.channels.length === 0
      ? toMessage("server.live.thePlaylistHasNoChannels")
      : parsed;
  };

  const channelsOf = async (
    source: StoredLiveSource,
  ): Promise<{ channels: ParsedChannel[]; guideUrl: string | null } | Message> => {
    switch (source.kind) {
      case "stream":
      case "embed":
        return { channels: oneChannel(source, source.address ?? ""), guideUrl: null };
      case "playlistUrl":
        return readPlaylist(
          source,
          source.address === null
            ? null
            : await readRemoteText(source.address, MOST_PLAYLIST_BYTES, fetcher),
          source.address,
        );
      case "playlistFile":
        return readPlaylist(source, source.playlist, null);
      case "tuner": {
        const lineup =
          source.address === null ? null : await readTunerLineup(source.address, fetcher);

        return lineup === null
          ? toMessage("server.live.theTunerCouldNotBeReached")
          : { channels: lineup, guideUrl: null };
      }
      case "xtream":
        return readXtream(source);
    }
  };

  /**
   * The user agent a source asks its provider as: the one an Xtream source names, for a provider
   * that turns away players it does not know, or else Valence's own, the same for its lists and its
   * streams; a source of any other kind asks as its playlist says.
   *
   * @param source - The source.
   * @returns The user agent, or nothing to ask as the request would anyway.
   */
  const askingAsOf = (source: StoredLiveSource | null): string | null =>
    source?.kind === "xtream" ? (source.xtream?.userAgent ?? ourUserAgent) : null;

  /**
   * How the server asks as a user agent, or as it would anyway where there is none.
   *
   * @param userAgent - The user agent.
   * @returns How to send requests.
   */
  const sendingAsAgent = (userAgent: string | null): typeof fetch =>
    userAgent === null
      ? fetcher
      : (input, init) => {
          const headers = new Headers(init?.headers);

          headers.set("user-agent", userAgent);

          return fetcher(input, { ...init, headers });
        };

  /**
   * Keeps what a provider said about an account, over the source as it is now rather than as it was
   * before the provider was asked, which can take a while: an administrator who saved a new
   * password, categories or user agent meanwhile keeps them.
   *
   * @param sourceId - The source.
   * @param account - What the provider said.
   */
  const keepAccount = async (sourceId: string, account: XtreamAccount): Promise<void> => {
    const latest = await store.readSource(sourceId);

    if (latest?.xtream !== null && latest?.xtream !== undefined) {
      await store.changeSource(sourceId, { xtream: { ...latest.xtream, account } });
    }
  };

  /**
   * How the server asks for a source's lists and guide: as the user agent it asks its provider as.
   *
   * @param source - The source.
   * @returns How to send its requests.
   */
  const sendingAs = (source: StoredLiveSource | null): typeof fetch =>
    sendingAsAgent(askingAsOf(source));

  const readXtream = async (
    source: StoredLiveSource,
  ): Promise<{ channels: ParsedChannel[]; guideUrl: string | null } | Message> => {
    const login = loginOf(source);

    if (login === null || source.xtream === null) {
      return toMessage("server.live.theProviderRefusedTheLogin");
    }

    const send = sendingAs(source);
    const read = await readXtreamAccount(login, now(), send);

    if ("code" in read) {
      return read;
    }

    const { account } = read;

    await keepAccount(source.id, account);

    if (account.status === "expired" || account.status === "disabled") {
      return account.status === "expired"
        ? toMessage("server.live.theAccountHasExpired")
        : toMessage("server.live.theAccountIsDisabled");
    }

    const lineup = await readXtreamLineup(login, send);

    if ("code" in lineup) {
      return lineup;
    }

    const channels = xtreamChannelsOf(lineup, source.xtream.categoryIds, login, {
      userAgent: askingAsOf(source),
      streamFormat: source.xtream.streamFormat ?? "ts",
    });

    return channels.length === 0
      ? toMessage("server.live.thePlaylistHasNoChannels")
      : { channels, guideUrl: xtreamApiAddressOf(login, "xmltv.php") };
  };

  const refreshed = async (source: StoredLiveSource): Promise<LiveSource> => {
    heldToThePublic.delete(source.id);

    try {
      return await readAgain(source);
    } catch (error) {
      const problem = toMessage("server.live.thePlaylistCouldNotBeRead");

      warn(
        `live tv: reading ${source.name} failed part of the way through: ${error instanceof Error ? error.message : String(error)}`,
      );
      await store.changeSource(source.id, { problem, refreshedAt: now() });

      return shownOf({ ...source, problem, refreshedAt: now() });
    }
  };

  const readAgain = async (source: StoredLiveSource): Promise<LiveSource> => {
    const read = await channelsOf(source);

    const latest =
      source.kind === "xtream" ? ((await store.readSource(source.id)) ?? source) : source;

    if ("code" in read) {
      warn(`live tv: ${source.name} could not be read`);
      await store.changeSource(source.id, { problem: read, refreshedAt: now() });

      return shownOf({ ...latest, problem: read, refreshedAt: now() });
    }

    const guideUrls = (source.guideUrl ?? read.guideUrl ?? "")
      .split(/[\s,]+/u)
      .filter((address) => address !== "");
    const at = now();
    const window = {
      from: new Date(at.getTime() - GUIDE_KEEPS_BEHIND_MS),
      until: new Date(at.getTime() + GUIDE_KEEPS_AHEAD_MS),
    };
    const readGuides = await Promise.all(
      guideUrls.map(async (address) => {
        const text = await readRemoteText(address, MOST_GUIDE_BYTES, sendingAs(source));

        return text === null ? null : parseXmltv(text, window);
      }),
    );
    const guides = readGuides.filter((one) => one !== null);
    const guide =
      guides.length === 0
        ? null
        : {
            names: new Map(guides.flatMap((one) => [...one.names])),
            programmes: [
              ...new Map(
                guides
                  .flatMap((one) => one.programmes)
                  .map((programme) => [
                    `${programme.guideId}\n${programme.startsAt.toISOString()}`,
                    programme,
                  ]),
              ).values(),
            ],
          };
    const channels = guide === null ? read.channels : matchGuideIds(read.channels, guide.names);

    await store.replaceChannels(
      source.id,
      channels.map((channel, position) => ({
        ...channel,
        id: liveChannelIdOf(
          source.id,
          source.kind === "xtream" ? xtreamChannelKeyOf(channel.streamUrl) : channel.streamUrl,
        ),
        sourceId: source.id,
        position,
        health: null,
        route: null,
        checkedAt: null,
      })),
    );

    if (guide !== null) {
      await store.replaceProgrammes(source.id, guide.programmes);
    }

    const problem =
      guides.length < guideUrls.length ? toMessage("server.live.theGuideCouldNotBeRead") : null;

    await store.changeSource(source.id, {
      channelCount: channels.length,
      refreshedAt: at,
      problem,
    });

    return shownOf({ ...latest, channelCount: channels.length, refreshedAt: at, problem });
  };

  const xtreamOf = async (
    channelId: string,
  ): Promise<{
    channel: StoredLiveChannel;
    login: XtreamLogin;
    send: typeof fetch;
    streamId: string;
    archiveDays: number;
  } | null> => {
    const channel = await store.readChannel(channelId);
    const source = channel === null ? null : await store.readSource(channel.sourceId);
    const login = source === null || source.kind !== "xtream" ? null : loginOf(source);
    const archiveDays = channel?.archiveDays ?? null;

    return channel === null || login === null || archiveDays === null
      ? null
      : {
          channel,
          login,
          send: sendingAs(source),
          streamId: xtreamChannelKeyOf(channel.streamUrl).slice("xtream:".length),
          archiveDays,
        };
  };

  const categoriesOf = async (
    login: XtreamLogin,
    chosen: string[] | null,
    send: typeof fetch = sendingAsAgent(ourUserAgent),
  ): Promise<XtreamCategories | Message> => {
    const read = await readXtreamAccount(login, now(), send);

    if ("code" in read) {
      return read;
    }

    const { account } = read;

    if (account.status === "expired" || account.status === "disabled") {
      return account.status === "expired"
        ? toMessage("server.live.theAccountHasExpired")
        : toMessage("server.live.theAccountIsDisabled");
    }

    const lineup = await readXtreamLineup(login, send);

    return "code" in lineup ? lineup : { account, categories: xtreamCategoriesOf(lineup), chosen };
  };

  return {
    sources: async () => (await store.listSources()).map(shownOf),

    add: async (asked) => {
      const source: StoredLiveSource = {
        id: randomUUID(),
        name: asked.name,
        kind: asked.kind,
        address:
          asked.kind === "playlistFile"
            ? null
            : asked.kind === "xtream"
              ? (xtreamServerOf(asked.address) ?? asked.address)
              : asked.address,
        guideUrl: asked.guideUrl,
        logoUrl: asked.kind === "stream" || asked.kind === "embed" ? asked.logoUrl : null,
        playlist: asked.kind === "playlistFile" ? asked.playlist : null,
        channelCount: 0,
        refreshedAt: null,
        problem: null,
        xtream:
          asked.kind === "xtream"
            ? {
                username: asked.username,
                password: asked.password,
                categoryIds: asked.categoryIds,
                account: null,
                userAgent: asked.userAgent ?? null,
              }
            : null,
        createdAt: now(),
      };

      await store.addSource(source);

      return refreshed(source);
    },

    remove: (id) => {
      heldToThePublic.delete(id);

      return store.removeSource(id);
    },

    refresh: async (id) => {
      const source = await store.readSource(id);

      return source === null ? null : refreshed(source);
    },

    recordingsOf: async (channelId) => {
      const held = await xtreamOf(channelId);

      return held === null
        ? null
        : readXtreamRecordings(held.login, held.streamId, held.archiveDays, now(), held.send);
    },

    recordingAddressOf: async (channelId, startsAt, endsAt) => {
      const held = await xtreamOf(channelId);

      if (held === null) {
        return null;
      }

      const start = startsAt.getTime();
      const minutes = Math.ceil((endsAt.getTime() - start) / MINUTE_MS);

      if (
        minutes < 1 ||
        minutes > MOST_RECORDING_MINUTES ||
        start > now().getTime() ||
        start < now().getTime() - held.archiveDays * DAY_MS
      ) {
        return toMessage("error.live.thatProgrammeCannotBeCaughtUpOn");
      }

      const read = await readXtreamAccount(held.login, now(), held.send);

      if ("code" in read) {
        return read;
      }

      return xtreamRecordingAddressOf(
        held.login,
        held.streamId,
        minutes,
        xtreamClockOf(startsAt, read.timezone ?? "UTC"),
      );
    },

    accountOf: async (sourceId) => {
      const source = await store.readSource(sourceId);
      const login = source === null ? null : loginOf(source);

      if (source === null || source.xtream === null || login === null) {
        return null;
      }

      const read = await readXtreamAccount(login, now(), sendingAs(source));

      if ("code" in read) {
        return read;
      }

      await keepAccount(sourceId, read.account);

      return read.account;
    },

    isXtream: async (channel) => (await store.readSource(channel.sourceId))?.kind === "xtream",

    roomFor: async (channel) => {
      const source = await store.readSource(channel.sourceId);

      return source?.kind === "xtream" ? (source.xtream?.account?.maxConnections ?? null) : null;
    },

    xtreamCategories: (login) =>
      categoriesOf(
        { ...login, address: xtreamServerOf(login.address) ?? login.address },
        null,
        sendingAsAgent(login.userAgent ?? ourUserAgent),
      ),

    xtreamCategoriesOf: async (id) => {
      const source = await store.readSource(id);
      const login = source === null ? null : loginOf(source);

      return source === null || login === null
        ? null
        : categoriesOf(login, source.xtream?.categoryIds ?? null, sendingAs(source));
    },

    changeLogo: async (id, logoUrl) => {
      const source = await store.readSource(id);

      if (source === null) {
        return null;
      }

      await store.changeSource(id, { logoUrl });

      return refreshed({ ...source, logoUrl });
    },

    isEmbedded: async (channel) => (await store.readSource(channel.sourceId))?.kind === "embed",

    isFromThePublicInternet: async (channel) => {
      const remembered = heldToThePublic.get(channel.sourceId);

      if (remembered !== undefined) {
        return remembered;
      }

      const source = await store.readSource(channel.sourceId);

      const held =
        (source?.kind === "playlistUrl" || source?.kind === "xtream") &&
        source.address !== null &&
        !(await isLocalWebAddress(source.address, resolve));

      heldToThePublic.set(channel.sourceId, held);

      return held;
    },

    changeGuide: async (id, guideUrl) => {
      const source = await store.readSource(id);

      if (source === null) {
        return null;
      }

      await store.changeSource(id, { guideUrl });

      return refreshed({ ...source, guideUrl });
    },

    change: async (id, change) => {
      const source = await store.readSource(id);

      if (source === null) {
        return null;
      }

      const address =
        change.address === undefined
          ? undefined
          : source.kind === "xtream"
            ? PageAddressSchema.transform((given) => xtreamServerOf(given) ?? given).safeParse(
                change.address,
              )
            : (source.kind === "embed" ? PageAddressSchema : LiveAddressSchema).safeParse(
                change.address,
              );

      const logo =
        change.logoUrl === undefined || change.logoUrl === null
          ? undefined
          : LiveAddressSchema.safeParse(change.logoUrl);

      if ((address !== undefined && !address.success) || (logo !== undefined && !logo.success)) {
        return toMessage("error.live.thatAddressCannotBeRead");
      }

      const xtream: XtreamSettings | null =
        source.xtream === null ||
        (change.username === undefined &&
          change.password === undefined &&
          change.categoryIds === undefined &&
          change.userAgent === undefined &&
          change.streamFormat === undefined)
          ? null
          : {
              ...source.xtream,
              ...(change.username === undefined ? {} : { username: change.username }),
              ...(change.password === undefined ? {} : { password: change.password }),
              ...(change.categoryIds === undefined ? {} : { categoryIds: change.categoryIds }),
              ...(change.userAgent === undefined ? {} : { userAgent: change.userAgent }),
              ...(change.streamFormat === undefined ? {} : { streamFormat: change.streamFormat }),
            };

      const next = {
        ...(change.name === undefined ? {} : { name: change.name }),
        ...(address === undefined ? {} : { address: address.data }),
        ...(change.playlist === undefined ? {} : { playlist: change.playlist }),
        ...(change.logoUrl === undefined ? {} : { logoUrl: change.logoUrl }),
        ...(xtream === null ? {} : { xtream }),
      };

      await store.changeSource(id, next);
      heldToThePublic.delete(id);

      const changed = { ...source, ...next };

      const isOneChannel = source.kind === "stream" || source.kind === "embed";
      const isReadAgain =
        address !== undefined ||
        change.playlist !== undefined ||
        xtream !== null ||
        (isOneChannel && (change.name !== undefined || change.logoUrl !== undefined));

      return isReadAgain ? refreshed(changed) : shownOf(changed);
    },

    refreshAll: async () => {
      const sources = await store.listSources();

      for (const source of sources) {
        await refreshed(source);
      }

      return sources.length;
    },

    checkAll: async () => {
      const counts: Record<LiveHealth, number> = {
        onAir: 0,
        offAir: 0,
        refused: 0,
        gone: 0,
        unreachable: 0,
        notAStream: 0,
        unsure: 0,
      };
      const [channels, sources] = await Promise.all([store.listChannels(), store.listSources()]);
      const embedded = new Set(
        sources.filter((source) => source.kind === "embed").map((source) => source.id),
      );
      const limited = new Set(
        sources.filter((source) => source.kind === "xtream").map((source) => source.id),
      );
      const checked = channels.filter((channel) => !limited.has(channel.sourceId));
      let next = 0;

      const work = async () => {
        while (next < checked.length) {
          const channel = checked[next];

          next += 1;

          if (channel !== undefined && embedded.has(channel.sourceId)) {
            const { health } = await checkEmbed(channel.streamUrl, channel, fetcher);

            routes?.choose(channel.id, "direct");
            await store.noteHealth(channel.id, health, "direct", now());
            counts[health] += 1;
          } else if (channel !== undefined) {
            const direct = await checkChannel(
              channel.streamUrl,
              channel,
              routes?.fetcherOf("direct") ?? fetcher,
            );
            const proxied =
              (direct === "refused" || direct === "unreachable") && routes?.hasProxy === true
                ? await checkChannel(channel.streamUrl, channel, routes.fetcherOf("proxy"))
                : null;
            const usesProxy = proxied === "onAir" || proxied === "offAir";
            const health = usesProxy ? proxied : direct;
            const route = usesProxy ? "proxy" : "direct";

            routes?.choose(channel.id, route);
            await store.noteHealth(channel.id, health, route, now());
            counts[health] += 1;
          }
        }
      };

      await Promise.all(Array.from({ length: CHECKS_AT_ONCE }, work));

      return counts;
    },

    guide: async (profileId, from, until, showsAdult = true) => {
      const [sources, channels, offsets, favourites] = await Promise.all([
        store.listSources(),
        store.listChannels(),
        store.listGuideOffsets(),
        profileId === null ? Promise.resolve(new Set<string>()) : store.favouritesOf(profileId),
      ]);
      const reach = Math.max(0, ...offsets.map((offset) => Math.abs(offset.minutes))) * MINUTE_MS;
      const programmes = await store.listProgrammes(
        new Date(from.getTime() - reach),
        new Date(until.getTime() + reach),
      );
      const offsetOf = new Map(
        channels.map((channel) => [channel.id, guideOffsetOf(channel, offsets) * MINUTE_MS]),
      );
      const order = new Map(sources.map((source, at) => [source.id, at]));
      const embedded = new Set(
        sources.filter((source) => source.kind === "embed").map((source) => source.id),
      );
      const shown = channels
        .filter((channel) => showsAdult || channel.isAdult !== true)
        .sort(
          (left, right) =>
            (order.get(left.sourceId) ?? 0) - (order.get(right.sourceId) ?? 0) ||
            left.position - right.position,
        );
      const byGuide = new Map<string, string[]>();

      for (const channel of shown) {
        if (channel.guideId !== null) {
          const key = `${channel.sourceId}\n${channel.guideId}`;

          addToGroup(byGuide, key, channel.id);
        }
      }

      return {
        hasProxy: routes?.hasProxy ?? false,
        channels: shown.map((channel) => ({
          id: channel.id,
          sourceId: channel.sourceId,
          number: channel.number,
          name: channel.name,
          group: channel.group,
          region: likelyRegionOf(channel.guideId),
          health: channel.health,
          checkedAt: channel.checkedAt?.toISOString() ?? null,
          hasLogo: channel.logoUrl !== null,
          isFavourite: favourites.has(channel.id),
          isEmbedded: embedded.has(channel.sourceId),
          isAdult: channel.isAdult ?? false,
          archiveDays: channel.archiveDays ?? null,
          guideOffsetMinutes: (offsetOf.get(channel.id) ?? 0) / MINUTE_MS,
        })),
        programmes: programmes.flatMap((programme) =>
          (byGuide.get(`${programme.sourceId}\n${programme.guideId}`) ?? []).flatMap(
            (channelId) => {
              const moved = offsetOf.get(channelId) ?? 0;
              const startsAt = programme.startsAt.getTime() + moved;
              const endsAt = programme.endsAt.getTime() + moved;

              return endsAt <= from.getTime() || startsAt >= until.getTime()
                ? []
                : [
                    {
                      channelId,
                      startsAt: new Date(startsAt).toISOString(),
                      endsAt: new Date(endsAt).toISOString(),
                      title: programme.title,
                      subtitle: programme.subtitle,
                      description: programme.description,
                      category: programme.category,
                    },
                  ];
            },
          ),
        ),
      };
    },

    offsetGuide: async (channelId, scope, minutes) => {
      const channel = await store.readChannel(channelId);
      const key = channel === null ? null : guideOffsetKeyOf(channel, scope);

      if (channel === null || key === null) {
        return null;
      }

      await store.setGuideOffset(scope, key, minutes);

      return guideOffsetOf(channel, await store.listGuideOffsets());
    },

    channel: (id) => store.readChannel(id),

    keep: async (profileId, channelId) => {
      if ((await store.readChannel(channelId)) === null) {
        return false;
      }

      await store.keep(profileId, channelId);

      return true;
    },

    drop: (profileId, channelId) => store.drop(profileId, channelId),
  };
};

export type { LiveTvServiceOptions };

export { createLiveTvService };
