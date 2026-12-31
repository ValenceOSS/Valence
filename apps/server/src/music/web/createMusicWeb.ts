import { AsyncLocalStorage } from "node:async_hooks";
import { isPublicAddress } from "@ValenceCore/network/isPublicAddress";
import { readBodyUpTo } from "@ValenceCore/network/readBodyUpTo";
import { createPinnedFetch } from "@ValenceServer/web/createPinnedFetch";
import { JsonValueSchema } from "@ValenceContracts/schemas/JsonValue";
import { nameOfSource } from "@ValenceServer/sources/nameOfSource";
import { isPublicWebAddress } from "@ValenceServer/live/isPublicWebAddress";
import { reportStatus } from "@ValenceServer/sources/reportStatus";
import { troubleWatch } from "@ValenceServer/sources/troubleWatch";
import { deezerTroubleOf } from "@ValenceServer/music/web/deezer/deezerTroubleOf";
import type { Resolve } from "@ValenceServer/live/isPublicWebAddress";
import type { TroubleReason } from "@ValenceServer/sources/SourceTrouble";
import type { JsonValue } from "@ValenceContracts/schemas/JsonValue";
import type { Watched } from "@ValenceServer/sources/createTroubleWatch";
import type { MusicBrainzServer } from "@ValenceContracts/schemas/MusicBrainzServer";
import { mirroredMusicBrainzAddress } from "@ValenceServer/music/web/mirroredMusicBrainzAddress";

type WebFetch = (
  url: string,
  init: {
    headers: Record<string, string>;
    signal: AbortSignal;
    method?: "POST";
    body?: string;
    redirect?: "manual";
  },
) => Promise<Response>;

type MusicWeb = {
  json: (url: string) => Promise<JsonValue | null>;
  reachJson?: (url: string) => Promise<JsonValue | null | undefined>;
  bytes: (url: string) => Promise<Uint8Array | null>;
  text: (url: string) => Promise<string | null>;
  failures?: () => number;
  tracked?: <Answer>(work: () => Promise<Answer>) => { answer: Promise<Answer>; hurry: () => void };
  urgent?: MusicWeb;
  soon?: MusicWeb;
  idle?: MusicWeb;
};

type Level = "urgent" | "soon" | "background" | "idle";

const RANKS: Readonly<Record<Level, number>> = { urgent: 3, soon: 2, background: 1, idle: 0 };

type Priority = { level: Level; askedAt: number };

type QueryWeb = {
  post: (url: string, body: JsonValue) => Promise<JsonValue | null>;
};

type MusicWebOptions = {
  userAgent: string;
  spacingMs: Readonly<Record<string, number>>;
  fetchImpl?: WebFetch;
  wait?: (ms: number) => Promise<void>;
  now?: () => number;
  timeoutMs?: number;
  resolve?: Resolve;
  onLongWait?: (host: string, waitedMs: number, ahead: number, level: Level) => void;
  musicBrainzServer?: () => Promise<MusicBrainzServer>;
  onMirrorHeard?: (server: MusicBrainzServer, isReachable: boolean) => void;
};

const DEFAULT_SPACING_MS = 250;

const STARVED_AFTER_MS = 5000;

const LONG_WAIT_MS = 20_000;

const LONG_URGENT_WAIT_MS = 3000;

const MOST_REDIRECTS = 3;

const MOST_BODY_BYTES = 32 * 1024 * 1024;

const RETRIES = 2;

const GIVES_UP_AFTER_MS = 20_000;

const BACKOFF_MS = 2000;

const LONGEST_RETRY_WAIT_MS = 15_000;

const MUSICBRAINZ_HOST = "musicbrainz.org";

const MUSICBRAINZ_SERVICE = "/ws/2/";

const MIRROR_RESTS_FOR_MS = 60_000;

/**
 * How long a site that said it was busy asked to be left before being asked again, from its
 * Retry-After header in seconds or as a date, and never longer than fifteen seconds, so one slow
 * site cannot hold everyone waiting behind it.
 *
 * @param answer - What the site answered.
 * @param now - The time now, in milliseconds.
 * @returns How long to wait, or nothing where it did not say.
 */
const retryAfterMs = (answer: Response, now: number): number => {
  const said = answer.headers.get("retry-after")?.trim() ?? "";
  const seconds = Number(said);
  const asked =
    said === "" ? 0 : Number.isFinite(seconds) ? seconds * 1000 : Date.parse(said) - now;

  return Number.isFinite(asked) ? Math.min(Math.max(asked, 0), LONGEST_RETRY_WAIT_MS) : 0;
};

const DEEZER_API = "api.deezer.com";

const LIMITS_WITH_503 = new Set(["musicbrainz.org"]);

const WHILE_BUSY_EVERYWHERE_RETRIES = 4;

const BUSY_FOR_EVERYBODY = new Set(["global", "search"]);

/**
 * Whether a site turned a request away because it is too busy for everybody — all of MusicBrainz, or
 * the search everybody shares — rather than because of how often this server asks, as MusicBrainz
 * says in its rate limit headers.
 *
 * @param answer - What the site answered.
 * @returns Whether it is busy for everybody.
 */
const isBusyEverywhere = (answer: Response): boolean =>
  BUSY_FOR_EVERYBODY.has(answer.headers.get("x-ratelimit-zone")?.trim().toLowerCase() ?? "");

/**
 * The server's way out to the services music is described by, made to be a good guest on each.
 *
 * Every request says who is asking, since MusicBrainz refuses anonymous callers and the others ask
 * for the same courtesy. Requests to one site are spaced out by however long that site asks —
 * MusicBrainz one a second, the free TheAudioDB key thirty a minute — and queued rather than fired
 * together, however many albums a scan turns up at once. A site that says it is busy is given a
 * moment, or as long as it asks, and asked again a couple of times before the answer is taken as
 * nothing; one busy for everybody rather than with this server is asked again as soon as it says,
 * a few times more. One that does not answer within twenty seconds is given up on, so one slow
 * picture cannot hold a whole scan.
 *
 * What somebody is waiting on goes through `urgent`, which shares the same queues and pacing but is
 * let through ahead of everything asked in the background, so opening a page is not held behind a
 * library's worth of lookups; and the newest of those goes first, so the page somebody has just
 * opened is not held behind one they have already left — unless one has waited five seconds, which
 * then goes first, so a stream of newer lookups cannot hold an older one back for long. Pictures
 * somebody will see go through `soon`, after anything somebody is waiting on and before the
 * background, the newest first, so a page of pictures still being found never holds a page itself
 * back, and the pictures of the page somebody is on come before those of pages they have left. The same
 * JSON asked for twice at once is asked for once, and somebody waiting on it lifts it to their own
 * level, as new as their own asking where that is urgent or a picture, so a page is never held
 * behind a lookup a scan or another page happened to queue first. Work can be followed, too: every
 * lookup made for it is noted, so somebody who comes to wait on that work later, such as a picture
 * warmed up ahead and then opened, can bring all of them to the front of the pictures. What nobody is waiting on and no scan needs, such
 * as reading ahead what the charts show, goes through `idle`, which is let through only when nothing
 * else is waiting.
 *
 * Nothing it is asked can fail the caller: an unreachable site, a refusal or an answer that is not
 * what was asked for all come back as nothing. It counts the times nothing came back because a site
 * could not be reached or was failing, or sent JSON that could not be read to the end, apart from a
 * site saying it has nothing, so a caller can
 * tell "not found" from "could not ask". What went wrong — a rate limit, a refusal, a fault or no
 * answer at all — is reported to the trouble watch as well, so a cache does not keep it and a
 * search can say why it found nothing.
 *
 * A MusicBrainz lookup is asked of the admin's own MusicBrainz server first where there is one, as
 * fast as it answers. Where that server cannot be reached or is failing, the lookup is asked of
 * musicbrainz.org at its own pace instead, unless the admin said not to, and the server is left
 * alone for a minute before it is tried again; its saying it has nothing is taken as it stands.
 *
 * Pictures and pages are fetched only from public addresses, checked again at every redirect, and
 * only up to thirty-two mebibytes of them are read.
 *
 * @param options - Who to say is asking, how far apart to space each site's requests, how long to
 *   wait for an answer, who to tell when a lookup waited twenty seconds or more for its turn, which
 *   MusicBrainz server to ask and who to tell whether it answered, and — for a test — how
 *   to fetch, wait and tell the time.
 * @returns A way to ask for JSON, and one that answers nothing at all where the site couldn't be
 *   reached, apart from null where it refused; to send a query for JSON; to ask for a picture and a page; and how many asks so
 *   far could not be answered; to follow some work and hurry what it asks; and the same, asked ahead of everything else, ahead of the
 *   background alone, and behind it all.
 */
const createMusicWeb = ({
  userAgent,
  spacingMs,
  fetchImpl,
  wait = async (ms) => new Promise((resolve) => setTimeout(resolve, ms)),
  now = () => Date.now(),
  timeoutMs = GIVES_UP_AFTER_MS,
  resolve,
  onLongWait,
  musicBrainzServer,
  onMirrorHeard,
}: MusicWebOptions): MusicWeb & QueryWeb => {
  const plain: WebFetch = fetchImpl ?? ((url, init) => fetch(url, init));
  const pinned: WebFetch =
    fetchImpl ??
    createPinnedFetch(
      isPublicAddress,
      () => new TypeError("that address is not on the public internet"),
    );
  const nextAllowed = new Map<string, number>();
  const waiting = new Map<
    string,
    { priority: Priority; queuedAt: number; ahead: number; go: () => void }[]
  >();
  const sharing = new Map<
    string,
    { priority: Priority; answer: Promise<Watched<JsonValue | null>> }
  >();
  const busy = new Set<string>();
  const resting = new Set<string>();
  const asking = new AsyncLocalStorage<{ priorities: Set<Priority>; isHurried: boolean }>();
  let failed = 0;
  let asks = 0;
  let mirrorRestsUntil = 0;

  const priorityOf = (level: Level): Priority => {
    asks += 1;

    return { level, askedAt: asks };
  };

  const serveNext = (host: string, isRested = false) => {
    const line = waiting.get(host) ?? [];

    if (busy.has(host) || line.length === 0 || (resting.has(host) && !isRested)) {
      return;
    }

    const gap = (nextAllowed.get(host) ?? 0) - now();

    if (gap > 0 && !isRested) {
      resting.add(host);
      void wait(gap).then(() => {
        serveNext(host, true);
        resting.delete(host);
      });

      return;
    }

    const starved = line.findIndex(
      (one) => one.priority.level === "urgent" && now() - one.queuedAt >= STARVED_AFTER_MS,
    );
    const newestAt = (level: Level) =>
      line.reduce(
        (newest, one, at) =>
          one.priority.level === level &&
          (newest === -1 || one.priority.askedAt > (line[newest]?.priority.askedAt ?? 0))
            ? at
            : newest,
        -1,
      );
    const urgent = starved === -1 ? newestAt("urgent") : starved;
    const soon = newestAt("soon");
    const background = line.findIndex((one) => one.priority.level === "background");
    const [next] = line.splice(
      urgent !== -1 ? urgent : soon !== -1 ? soon : Math.max(background, 0),
      1,
    );

    if (next !== undefined) {
      const waitedMs = now() - next.queuedAt;

      if (waitedMs >= (next.priority.level === "urgent" ? LONG_URGENT_WAIT_MS : LONG_WAIT_MS)) {
        onLongWait?.(host, waitedMs, next.ahead, next.priority.level);
      }

      busy.add(host);
      next.go();
    }
  };

  const inTurn = async <T>(
    host: string,
    work: () => Promise<T>,
    priority: Priority,
    spacedMs: number,
  ): Promise<T> => {
    await new Promise<void>((go) => {
      const line = waiting.get(host) ?? [];

      waiting.set(host, [...line, { priority, queuedAt: now(), ahead: line.length, go }]);
      serveNext(host);
    });

    try {
      const gap = (nextAllowed.get(host) ?? 0) - now();

      if (gap > 0) {
        await wait(gap);
      }

      nextAllowed.set(host, now() + spacedMs);

      return await work();
    } finally {
      busy.delete(host);
      serveNext(host);
    }
  };

  const sentChecked = async (
    url: string,
    init: Parameters<WebFetch>[1],
  ): Promise<Response | null> => {
    let at = url;

    for (let hop = 0; hop <= MOST_REDIRECTS; hop += 1) {
      if (!(await isPublicWebAddress(at, resolve))) {
        return null;
      }

      const answer = await pinned(at, { ...init, redirect: "manual" });
      const location = answer.headers.get("location");

      if (answer.status < 300 || answer.status >= 400 || location === null) {
        return answer;
      }

      void answer.body?.cancel();
      at = new URL(location, at).toString();
    }

    return null;
  };

  const reachAt = async (
    url: string,
    accept: string,
    body: JsonValue | null,
    isChecked: boolean,
    priority: Priority,
    reported: { failures: string | null; refusals: string },
    spacedMs: number,
  ): Promise<Response | null | undefined> => {
    const host = new URL(url).host;
    let status = 0;

    const failing = (reason: TroubleReason) => {
      if (reported.failures !== null) {
        failed += 1;
        troubleWatch.report({ source: nameOfSource(reported.failures), reason });
      }

      return undefined;
    };

    let retries = RETRIES;

    for (let attempt = 0; attempt <= retries; attempt += 1) {
      const init = {
        headers: {
          "user-agent": userAgent,
          accept,
          ...(body === null ? {} : { "content-type": "application/json" }),
        },
        ...(body === null ? {} : { method: "POST" as const, body: JSON.stringify(body) }),
      };
      const answer = await inTurn(
        host,
        async () => {
          const sent = { ...init, signal: AbortSignal.timeout(timeoutMs) };

          return (isChecked ? sentChecked(url, sent) : plain(url, sent)).catch(() => null);
        },
        priority,
        spacedMs,
      );

      if (answer === null) {
        return failing("unreachable");
      }

      ({ status } = answer);

      if (status !== 429 && status !== 503) {
        if (status >= 500) {
          return failing("faulty");
        }

        reportStatus(reported.refusals, status);

        return answer.ok ? answer : null;
      }

      const askedToWaitMs = retryAfterMs(answer, now());

      nextAllowed.set(host, Math.max(nextAllowed.get(host) ?? 0, now() + askedToWaitMs));

      if (isBusyEverywhere(answer)) {
        retries = WHILE_BUSY_EVERYWHERE_RETRIES;
      }

      if (attempt >= retries) {
        break;
      }

      await wait(
        isBusyEverywhere(answer)
          ? askedToWaitMs
          : Math.max(BACKOFF_MS * 2 ** Math.min(attempt, RETRIES), askedToWaitMs),
      );
    }

    return failing(
      status === 429 || (status === 503 && LIMITS_WITH_503.has(host)) ? "rateLimited" : "faulty",
    );
  };

  const reach = async (
    url: string,
    accept: string,
    body: JsonValue | null = null,
    isChecked = false,
    priority: Priority = priorityOf("background"),
  ): Promise<Response | null | undefined> => {
    followed(priority);

    const asked = new URL(url);
    const server =
      asked.host === MUSICBRAINZ_HOST && asked.pathname.startsWith(MUSICBRAINZ_SERVICE)
        ? await musicBrainzServer?.().catch(() => undefined)
        : undefined;
    const mirrored = server === undefined ? null : mirroredMusicBrainzAddress(url, server.address);

    if (
      server !== undefined &&
      mirrored !== null &&
      (!server.fallsBack || now() >= mirrorRestsUntil)
    ) {
      const answer = await reachAt(
        mirrored,
        accept,
        body,
        isChecked,
        priority,
        { failures: server.fallsBack ? null : url, refusals: url },
        new URL(mirrored).host === MUSICBRAINZ_HOST
          ? (spacingMs[MUSICBRAINZ_HOST] ?? DEFAULT_SPACING_MS)
          : 0,
      );

      onMirrorHeard?.(server, answer !== undefined);

      if (answer !== undefined || !server.fallsBack) {
        return answer;
      }

      mirrorRestsUntil = now() + MIRROR_RESTS_FOR_MS;
    }

    return reachAt(
      url,
      accept,
      body,
      isChecked,
      priority,
      { failures: url, refusals: url },
      spacingMs[asked.host] ?? DEFAULT_SPACING_MS,
    );
  };

  const ask = async (
    url: string,
    accept: string,
    body: JsonValue | null = null,
    isChecked = false,
    level: Level = "background",
  ): Promise<Response | null> => {
    const answer = await reach(url, accept, body, isChecked, priorityOf(level));

    return answer ?? null;
  };

  const unreadable = (url: string): null => {
    failed += 1;
    troubleWatch.report({ source: nameOfSource(url), reason: "faulty" });

    return null;
  };

  const readJson = async (url: string, answer: Response | null): Promise<JsonValue | null> => {
    if (answer === null) {
      return null;
    }

    const parsed = JsonValueSchema.safeParse(await answer.json().catch(() => undefined));

    if (!parsed.success) {
      return unreadable(url);
    }

    const trouble = new URL(url).host === DEEZER_API ? deezerTroubleOf(parsed.data) : null;

    if (trouble !== null) {
      failed += 1;
      troubleWatch.report({ source: nameOfSource(url), reason: trouble });

      return null;
    }

    return parsed.data;
  };

  const share = (url: string, priority: Priority) => {
    const answer = troubleWatch
      .contain(async () =>
        readJson(url, (await reach(url, "application/json", null, false, priority)) ?? null),
      )
      .finally(() => {
        sharing.delete(url);
      });
    const shared = { priority, answer };

    sharing.set(url, shared);

    return shared;
  };

  const hurried = (priority: Priority) => {
    if (RANKS[priority.level] <= RANKS.soon) {
      priority.level = "soon";
      priority.askedAt = priorityOf("soon").askedAt;
    }
  };

  const followed = (priority: Priority) => {
    const work = asking.getStore();

    if (work !== undefined) {
      work.priorities.add(priority);

      if (work.isHurried) {
        hurried(priority);
      }
    }
  };

  const tracked: NonNullable<MusicWeb["tracked"]> = (work) => {
    const following = { priorities: new Set<Priority>(), isHurried: false };

    return {
      answer: asking.run(following, work),
      hurry: () => {
        following.isHurried = true;
        following.priorities.forEach(hurried);
      },
    };
  };

  const facing = (level: Level): MusicWeb & QueryWeb => ({
    failures: () => failed,
    tracked,

    json: async (url) => {
      const shared = sharing.get(url) ?? share(url, priorityOf(level));

      followed(shared.priority);

      if (
        (level === "urgent" || level === "soon") &&
        RANKS[level] >= RANKS[shared.priority.level]
      ) {
        shared.priority.level = level;
        shared.priority.askedAt = priorityOf(level).askedAt;
      } else if (RANKS[level] > RANKS[shared.priority.level]) {
        shared.priority.level = level;
      }

      const { value, trouble } = await shared.answer;

      if (trouble !== null) {
        troubleWatch.report(trouble);
      }

      return value;
    },

    reachJson: async (url) => {
      const answer = await reach(url, "application/json", null, false, priorityOf(level));

      return answer === undefined ? undefined : readJson(url, answer);
    },

    post: async (url, body) =>
      readJson(url, await ask(url, "application/json", body, false, level)),

    bytes: async (url) => {
      const answer = await ask(url, "image/*", null, true, level);
      const read = answer === null ? null : await readBodyUpTo(answer, MOST_BODY_BYTES);

      return read === null || read.byteLength === 0 ? null : read;
    },

    text: async (url) => {
      const answer = await ask(url, "text/html", null, true, level);
      const read = answer === null ? null : await readBodyUpTo(answer, MOST_BODY_BYTES);

      return read === null ? null : new TextDecoder().decode(read);
    },
  });

  return {
    ...facing("background"),
    urgent: facing("urgent"),
    soon: facing("soon"),
    idle: facing("idle"),
  };
};

export type { MusicWeb, QueryWeb, WebFetch };

export { createMusicWeb };
