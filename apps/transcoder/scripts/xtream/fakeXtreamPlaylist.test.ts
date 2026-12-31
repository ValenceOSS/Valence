import { describe, expect, it } from "vitest";
import { fakeXtreamLineup } from "@ValenceTranscoder/xtream/fakeXtreamLineup";
import { fakeXtreamPlaylist } from "@ValenceTranscoder/xtream/fakeXtreamPlaylist";

const ORIGIN = "http://127.0.0.1:8440";

describe("fakeXtreamPlaylist", () => {
  it("names the provider guide in its header", () => {
    const playlist = fakeXtreamPlaylist(
      fakeXtreamLineup(1, 1, ORIGIN),
      ORIGIN,
      "someone",
      "secret",
    );

    expect(playlist.split("\n")[0]).toBe(
      `#EXTM3U url-tvg="${ORIGIN}/xmltv.php?username=someone&password=secret"`,
    );
  });

  it("lists each channel with its guide id, name, logo and category, then its stream", () => {
    const lines = fakeXtreamPlaylist(fakeXtreamLineup(2, 2, ORIGIN), ORIGIN, "someone", "secret")
      .split("\n")
      .slice(1);

    expect(lines).toStrictEqual([
      `#EXTINF:-1 tvg-id="uk-news-1.fake" tvg-name="UK News 1" tvg-logo="${ORIGIN}/images/10003.png" group-title="UK | News",UK News 1`,
      `${ORIGIN}/live/someone/secret/10003.ts`,
      `#EXTINF:-1 tvg-id="uk-sport-1.fake" tvg-name="UK Sport 1" tvg-logo="${ORIGIN}/images/10006.png" group-title="UK | Sport",UK Sport 1`,
      `${ORIGIN}/live/someone/secret/10006.ts`,
      "",
    ]);
  });
});
