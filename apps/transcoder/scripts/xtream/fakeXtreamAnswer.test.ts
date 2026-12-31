import { describe, expect, it } from "vitest";
import { fakeXtreamAnswer } from "@ValenceTranscoder/xtream/fakeXtreamAnswer";
import { fakeXtreamArguments } from "@ValenceTranscoder/xtream/fakeXtreamArguments";
import { fakeXtreamLineup } from "@ValenceTranscoder/xtream/fakeXtreamLineup";
import type { FakeXtream } from "@ValenceTranscoder/xtream/fakeXtreamArguments";
import type {
  FakeXtreamAnswer,
  FakeXtreamAsking,
} from "@ValenceTranscoder/xtream/fakeXtreamAnswer";

const ORIGIN = "http://127.0.0.1:8440";

const ACCOUNT = "username=valence&password=valence";

const NOW = new Date("2026-12-04T10:00:00Z");

const servingOf = (argv: readonly string[]): Extract<FakeXtream, { kind: "serve" }> => {
  const serving = fakeXtreamArguments(argv);

  if (serving.kind === "refused") {
    throw new Error(serving.message);
  }

  return serving;
};

const ask = (
  path: string,
  options: { argv?: readonly string[] } & Partial<Omit<FakeXtreamAsking, "url" | "serving">> = {},
): FakeXtreamAnswer =>
  fakeXtreamAnswer({
    url: new URL(path, ORIGIN),
    serving: servingOf(options.argv ?? ["--channels", "6", "--categories", "2"]),
    lineup: options.lineup ?? fakeXtreamLineup(6, 2, ORIGIN),
    open: options.open ?? 0,
    tokens: options.tokens ?? new Set(),
    newToken: options.newToken ?? "fresh",
    now: options.now ?? NOW,
  });

const bodyOf = (answer: FakeXtreamAnswer): string => (answer.kind === "json" ? answer.body : "");

describe("fakeXtreamAnswer", () => {
  describe("player_api.php", () => {
    it("describes the account and server where no action is named", () => {
      const answer = ask(`/player_api.php?${ACCOUNT}`, { open: 1 });

      expect(bodyOf(answer)).toBe(
        JSON.stringify({
          user_info: {
            username: "valence",
            password: "valence",
            message: "",
            auth: 1,
            status: "Active",
            exp_date: "1798970400",
            is_trial: "0",
            active_cons: "1",
            created_at: "1779098400",
            max_connections: "2",
            allowed_output_formats: ["ts"],
          },
          server_info: {
            url: "127.0.0.1",
            port: "8440",
            https_port: "",
            server_protocol: "http",
            rtmp_port: "",
            timezone: "Europe/London",
            timestamp_now: 1_796_378_400,
            time_now: "2026-12-04 10:00:00",
            process: true,
          },
        }),
      );
    });

    it("says an expired account expired three days ago", () => {
      const answer = ask(`/player_api.php?${ACCOUNT}`, {
        argv: ["--account", "expired"],
      });

      expect(bodyOf(answer)).toContain('"status":"Expired","exp_date":"1796119200"');
    });

    it("tells a wrong password so in the body, as panels do", () => {
      expect(ask("/player_api.php?username=valence&password=nope")).toStrictEqual({
        kind: "json",
        body: '{"user_info":{"auth":0}}',
      });
      expect(ask("/player_api.php")).toStrictEqual({
        kind: "json",
        body: '{"user_info":{"auth":0}}',
      });
    });

    it("lists the live categories", () => {
      expect(
        JSON.parse(bodyOf(ask(`/player_api.php?${ACCOUNT}&action=get_live_categories`))),
      ).toStrictEqual([
        { category_id: "1", category_name: "UK | News", parent_id: 0 },
        { category_id: "2", category_name: "UK | Sport", parent_id: 0 },
      ]);
    });

    it("lists every live channel, or one category of them", () => {
      expect(bodyOf(ask(`/player_api.php?${ACCOUNT}&action=get_live_streams`))).toBe(
        JSON.stringify(fakeXtreamLineup(6, 2, ORIGIN).streams),
      );
      expect(bodyOf(ask(`/player_api.php?${ACCOUNT}&action=get_live_streams&category_id=2`))).toBe(
        JSON.stringify(
          fakeXtreamLineup(6, 2, ORIGIN).streams.filter((stream) => stream.category_id === "2"),
        ),
      );
    });

    it("answers an action it does not know, or any action for an account that is not active, with nothing", () => {
      expect(bodyOf(ask(`/player_api.php?${ACCOUNT}&action=get_vod_streams`))).toBe("[]");
      expect(
        bodyOf(
          ask(`/player_api.php?${ACCOUNT}&action=get_live_streams`, {
            argv: ["--account", "disabled"],
          }),
        ),
      ).toBe("[]");
    });
  });

  describe("xmltv.php and get.php", () => {
    it("sends the guide and the playlist to the account", () => {
      expect(ask(`/xmltv.php?${ACCOUNT}`)).toStrictEqual({ kind: "guide" });

      const playlist = ask(`/get.php?${ACCOUNT}&type=m3u_plus&output=ts`);

      expect(playlist.kind === "playlist" && playlist.body).toContain(
        `${ORIGIN}/live/valence/valence/10003.ts`,
      );
    });

    it("refuses a wrong password, and an account that is not active", () => {
      expect(ask("/xmltv.php?username=valence&password=nope")).toStrictEqual({
        kind: "refused",
        status: 401,
      });
      expect(ask(`/get.php?${ACCOUNT}`, { argv: ["--account", "expired"] })).toStrictEqual({
        kind: "refused",
        status: 403,
      });
    });
  });

  describe("streams", () => {
    it("plays a channel by its stream id, with or without /live and .ts", () => {
      const [first] = fakeXtreamLineup(6, 2, ORIGIN).streams;

      expect(ask("/live/valence/valence/10003.ts")).toStrictEqual({
        kind: "stream",
        stream: first,
        token: null,
        catchUp: null,
      });
      expect(ask("/valence/valence/10003").kind).toBe("stream");
    });

    it("refuses a wrong password, a channel there is not, and HLS, which it does not offer", () => {
      expect(ask("/live/valence/nope/10003.ts")).toStrictEqual({ kind: "refused", status: 403 });
      expect(ask("/live/valence/valence/10004.ts")).toStrictEqual({ kind: "refused", status: 404 });
      expect(ask("/live/valence/valence/10003.m3u8")).toStrictEqual({
        kind: "refused",
        status: 404,
      });
    });

    it("refuses an account that is not active", () => {
      expect(
        ask("/live/valence/valence/10003.ts", { argv: ["--account", "disabled"] }),
      ).toStrictEqual({ kind: "refused", status: 403 });
    });

    it("refuses a stream once the account has every stream it may open", () => {
      expect(ask("/live/valence/valence/10003.ts", { open: 1 }).kind).toBe("stream");
      expect(ask("/live/valence/valence/10003.ts", { open: 2 })).toStrictEqual({
        kind: "refused",
        status: 403,
      });
    });

    it("sends a stream on to a one-time address first where it redirects", () => {
      const argv = ["--redirects"];

      expect(ask("/live/valence/valence/10003.ts", { argv, newToken: "abc" })).toStrictEqual({
        kind: "redirect",
        location: `${ORIGIN}/live/valence/valence/10003.ts?token=abc`,
        token: "abc",
      });
      expect(
        ask("/live/valence/valence/10003.ts?token=abc", { argv, tokens: new Set(["abc"]) }).kind,
      ).toBe("stream");
      expect(ask("/live/valence/valence/10003.ts?token=abc", { argv })).toStrictEqual({
        kind: "refused",
        status: 403,
      });
    });
  });

  describe("logos", () => {
    it("draws a logo for a channel that lists one", () => {
      const [first] = fakeXtreamLineup(6, 2, ORIGIN).streams;

      expect(ask("/images/10003.png")).toStrictEqual({ kind: "logo", stream: first });
    });

    it("has no logo for a channel that lists none, or one that is not there", () => {
      const lineup = fakeXtreamLineup(13, 1, ORIGIN);

      expect(ask("/images/10030.png", { lineup })).toStrictEqual({ kind: "refused", status: 404 });
      expect(ask("/images/gone-10039.png", { lineup })).toStrictEqual({
        kind: "refused",
        status: 404,
      });
    });
  });

  it("has nothing anywhere else", () => {
    expect(ask("/")).toStrictEqual({ kind: "refused", status: 404 });
  });

  describe("catching up", () => {
    it("plays a recording of a channel that keeps an archive, for as long as its programme", () => {
      const [first] = fakeXtreamLineup(6, 2, ORIGIN).streams;

      expect(ask("/timeshift/valence/valence/60/2026-12-04:09-00/10003.ts")).toStrictEqual({
        kind: "stream",
        stream: first,
        token: null,
        catchUp: { from: "2026-12-04:09-00", minutes: 60 },
      });
    });

    it("has no recording of a channel that keeps no archive, and refuses a wrong password", () => {
      expect(ask("/timeshift/valence/valence/60/2026-12-04:09-00/10006.ts")).toStrictEqual({
        kind: "refused",
        status: 404,
      });
      expect(ask("/timeshift/valence/nope/60/2026-12-04:09-00/10003.ts")).toStrictEqual({
        kind: "refused",
        status: 403,
      });
    });

    it("lists a channel’s programmes to catch up on", () => {
      const body = bodyOf(
        ask(`/player_api.php?${ACCOUNT}&action=get_simple_data_table&stream_id=10003`),
      );

      expect(body).toContain('"has_archive":1');
      expect(
        bodyOf(ask(`/player_api.php?${ACCOUNT}&action=get_simple_data_table&stream_id=1`)),
      ).toBe('{"epg_listings":[]}');
    });
  });
});
