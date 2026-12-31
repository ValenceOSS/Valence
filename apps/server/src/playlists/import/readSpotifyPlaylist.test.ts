import { describe, expect, it } from "vitest";
import { aWebThatAnswers } from "@ValenceServer/testing/aWebThatAnswers";
import { readSpotifyPlaylist } from "@ValenceServer/playlists/import/readSpotifyPlaylist";
import type { JsonValue } from "@ValenceContracts/schemas/JsonValue";

const ID = "37i9dQZF1DXcBWIGoYBM5M";

const embed = (entity: JsonValue) =>
  `<html><script id="__NEXT_DATA__" type="application/json">${JSON.stringify({
    props: { pageProps: { state: { data: { entity } } } },
  })}</script></html>`;

describe("readSpotifyPlaylist", () => {
  it("reads a public playlist’s name and songs from its link", async () => {
    const web = aWebThatAnswers(
      {},
      {
        [`embed/playlist/${ID}`]: embed({
          name: "Today’s Top Hits",
          trackList: [{ title: "Song", subtitle: "Artist" }, { title: "Broken" }],
        }),
      },
    );

    await expect(
      readSpotifyPlaylist(web, `https://open.spotify.com/playlist/${ID}?si=abc`),
    ).resolves.toEqual({
      name: "Today’s Top Hits",
      songs: [{ title: "Song", artist: "Artist", album: null }],
      skipped: 1,
    });
  });

  it("reads a playlist named by its id or its Spotify address", async () => {
    const web = aWebThatAnswers({}, { [`embed/playlist/${ID}`]: embed({ trackList: [] }) });

    await expect(readSpotifyPlaylist(web, ID)).resolves.toEqual({
      name: null,
      songs: [],
      skipped: 0,
    });
    await expect(readSpotifyPlaylist(web, `spotify:playlist:${ID}`)).resolves.not.toBeNull();
  });

  it("reads nothing from a link that is not a playlist or a page it cannot read", async () => {
    await expect(readSpotifyPlaylist(aWebThatAnswers({}), "not a link")).resolves.toBeNull();
    await expect(readSpotifyPlaylist(aWebThatAnswers({}), ID)).resolves.toBeNull();
    await expect(
      readSpotifyPlaylist(aWebThatAnswers({}, { [`embed/playlist/${ID}`]: "<html></html>" }), ID),
    ).resolves.toBeNull();
    await expect(
      readSpotifyPlaylist(aWebThatAnswers({}, { [`embed/playlist/${ID}`]: embed(null) }), ID),
    ).resolves.toBeNull();
  });
});
