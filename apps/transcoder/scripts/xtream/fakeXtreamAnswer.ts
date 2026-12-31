import type { FakeXtream } from "@ValenceTranscoder/xtream/fakeXtreamArguments";
import type {
  FakeXtreamLineup,
  FakeXtreamStream,
} from "@ValenceTranscoder/xtream/fakeXtreamLineup";
import { fakeXtreamDataTable } from "@ValenceTranscoder/xtream/fakeXtreamDataTable";
import { fakeXtreamPlaylist } from "@ValenceTranscoder/xtream/fakeXtreamPlaylist";

type FakeXtreamAnswer =
  | { kind: "json"; body: string }
  | { kind: "guide" }
  | { kind: "playlist"; body: string }
  | {
      kind: "stream";
      stream: FakeXtreamStream;
      token: string | null;
      catchUp: { from: string; minutes: number } | null;
    }
  | { kind: "redirect"; location: string; token: string }
  | { kind: "logo"; stream: FakeXtreamStream }
  | { kind: "refused"; status: number };

type FakeXtreamAsking = {
  url: URL;
  serving: Extract<FakeXtream, { kind: "serve" }>;
  lineup: FakeXtreamLineup;
  open: number;
  tokens: ReadonlySet<string>;
  newToken: string;
  now: Date;
};

const DAY_S = 24 * 60 * 60;

const STATUSES = { active: "Active", expired: "Expired", disabled: "Disabled" } as const;

const STREAM_PATH = /^\/(?:live\/)?([^/]+)\/([^/]+)\/(\d+)(\.ts|\.m3u8)?$/u;

const TIMESHIFT_PATH =
  /^\/timeshift\/([^/]+)\/([^/]+)\/(\d+)\/(\d{4}-\d{2}-\d{2}:\d{2}-\d{2})\/(\d+)\.ts$/u;

const LOGO_PATH = /^\/images\/(\d+)\.png$/u;

const TIMEZONE = "Europe/London";

/**
 * Writes a moment the way panels write their clock, to the second in UTC.
 *
 * @param at - The moment.
 * @returns It, as `YYYY-MM-DD hh:mm:ss`.
 */
const panelTimeOf = (at: Date): string => at.toISOString().slice(0, 19).replace("T", " ");

/**
 * What player_api.php says of the account and the server when asked with no action, with numbers
 * written as strings where panels write them so.
 *
 * @param asking - The request and the provider's state.
 * @returns The answer's body.
 */
const accountOf = ({ url, serving, open, now }: FakeXtreamAsking): string => {
  const seconds = Math.floor(now.getTime() / 1000);
  const expiresAt = serving.account === "expired" ? seconds - 3 * DAY_S : seconds + 30 * DAY_S;

  return JSON.stringify({
    user_info: {
      username: serving.username,
      password: serving.password,
      message: "",
      auth: 1,
      status: STATUSES[serving.account],
      exp_date: expiresAt.toString(),
      is_trial: "0",
      active_cons: open.toString(),
      created_at: (seconds - 200 * DAY_S).toString(),
      max_connections: serving.connections.toString(),
      allowed_output_formats: ["ts"],
    },
    server_info: {
      url: url.hostname,
      port: url.port,
      https_port: "",
      server_protocol: "http",
      rtmp_port: "",
      timezone: TIMEZONE,
      timestamp_now: seconds,
      time_now: panelTimeOf(now),
      process: true,
    },
  });
};

/**
 * What player_api.php answers: the account where no action is named, the live categories, the
 * live channels, all of them or one category's, and an empty list for any other action, as panels
 * answer one they do not know. A wrong username or password is told so in the body, with a 200,
 * as panels do.
 *
 * @param asking - The request and the provider's state.
 * @returns The answer.
 */
const apiAnswerOf = (asking: FakeXtreamAsking): FakeXtreamAnswer => {
  const { url, serving, lineup } = asking;

  if (
    url.searchParams.get("username") !== serving.username ||
    url.searchParams.get("password") !== serving.password
  ) {
    return { kind: "json", body: JSON.stringify({ user_info: { auth: 0 } }) };
  }

  const action = url.searchParams.get("action");

  if (action === null) {
    return { kind: "json", body: accountOf(asking) };
  }

  if (serving.account !== "active") {
    return { kind: "json", body: "[]" };
  }

  if (action === "get_live_categories") {
    return { kind: "json", body: JSON.stringify(lineup.categories) };
  }

  if (action === "get_simple_data_table") {
    const id = url.searchParams.get("stream_id");

    return {
      kind: "json",
      body: fakeXtreamDataTable(
        lineup.streams.find((stream) => stream.stream_id.toString() === id),
        asking.now,
        TIMEZONE,
      ),
    };
  }

  if (action === "get_live_streams") {
    const category = url.searchParams.get("category_id");

    return {
      kind: "json",
      body: JSON.stringify(
        category === null
          ? lineup.streams
          : lineup.streams.filter((stream) => stream.category_id === category),
      ),
    };
  }

  return { kind: "json", body: "[]" };
};

/**
 * What a stream address answers, live or caught up: refused for a wrong account, one that is not
 * active, or one with every stream it may have already open; sent on to a one-time address first
 * where the provider does that; and otherwise the channel, played as MPEG-TS, the only format this
 * provider offers. A recording is only there for a channel that keeps an archive.
 *
 * @param asking - The request and the provider's state.
 * @param asked - The account, the channel and its format, read from the address.
 * @param catchUp - Where a recording starts and how long it runs, or nothing for the live channel.
 * @returns The answer.
 */
const streamAnswerOf = (
  asking: FakeXtreamAsking,
  asked: {
    username: string | undefined;
    password: string | undefined;
    id: string | undefined;
    format: string | undefined;
  },
  catchUp: { from: string; minutes: number } | null,
): FakeXtreamAnswer => {
  const { url, serving, lineup, open, tokens, newToken } = asking;
  const { username, password, id, format } = asked;

  if (username !== serving.username || password !== serving.password) {
    return { kind: "refused", status: 403 };
  }

  const stream = lineup.streams.find((one) => one.stream_id.toString() === id);

  if (stream === undefined || format === ".m3u8" || (catchUp !== null && stream.tv_archive !== 1)) {
    return { kind: "refused", status: 404 };
  }

  if (serving.account !== "active") {
    return { kind: "refused", status: 403 };
  }

  const token = url.searchParams.get("token");

  if (serving.redirects && token === null) {
    const onward = new URL(url);

    onward.searchParams.set("token", newToken);

    return { kind: "redirect", location: onward.toString(), token: newToken };
  }

  if (token !== null && !tokens.has(token)) {
    return { kind: "refused", status: 403 };
  }

  return open >= serving.connections
    ? { kind: "refused", status: 403 }
    : { kind: "stream", stream, token, catchUp };
};

/**
 * What a stand-in Xtream provider answers a request with: player_api.php, the guide from
 * xmltv.php, the playlist from get.php, a channel's stream live or caught up, a channel's logo, or
 * a refusal, from the account it was started with and the streams it has open.
 *
 * @param asking - The request and the provider's state.
 * @returns The answer.
 */
const fakeXtreamAnswer = (asking: FakeXtreamAsking): FakeXtreamAnswer => {
  const { url, serving, lineup } = asking;

  if (url.pathname === "/player_api.php") {
    return apiAnswerOf(asking);
  }

  if (url.pathname === "/xmltv.php" || url.pathname === "/get.php") {
    if (
      url.searchParams.get("username") !== serving.username ||
      url.searchParams.get("password") !== serving.password
    ) {
      return { kind: "refused", status: 401 };
    }

    if (serving.account !== "active") {
      return { kind: "refused", status: 403 };
    }

    return url.pathname === "/xmltv.php"
      ? { kind: "guide" }
      : {
          kind: "playlist",
          body: fakeXtreamPlaylist(lineup, url.origin, serving.username, serving.password),
        };
  }

  const logo = LOGO_PATH.exec(url.pathname);

  if (logo !== null) {
    const stream = lineup.streams.find(
      (one) => one.stream_id.toString() === logo[1] && one.stream_icon.endsWith(url.pathname),
    );

    return stream === undefined ? { kind: "refused", status: 404 } : { kind: "logo", stream };
  }

  const shifted = TIMESHIFT_PATH.exec(url.pathname);

  if (shifted !== null) {
    const [, username, password, minutes, from, id] = shifted;

    return streamAnswerOf(
      asking,
      { username, password, id, format: ".ts" },
      { from: from ?? "", minutes: Number(minutes) },
    );
  }

  const streamed = STREAM_PATH.exec(url.pathname);

  if (streamed === null) {
    return { kind: "refused", status: 404 };
  }

  const [, username, password, id, format] = streamed;

  return streamAnswerOf(asking, { username, password, id, format }, null);
};

export type { FakeXtreamAnswer, FakeXtreamAsking };

export { fakeXtreamAnswer };
