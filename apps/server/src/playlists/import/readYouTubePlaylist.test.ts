import { describe, expect, it } from "vitest";
import { aWebThatAnswers } from "@ValenceServer/testing/aWebThatAnswers";
import { readYouTubePlaylist } from "@ValenceServer/playlists/import/readYouTubePlaylist";

const LINK = "https://music.youtube.com/playlist?list=PLabc123";

describe("readYouTubePlaylist", () => {
  it("reads a playlist’s songs a page at a time, telling artist and title apart", async () => {
    const web = aWebThatAnswers({
      "pageToken=next": {
        items: [{ snippet: { title: "Bad Guy", videoOwnerChannelTitle: "Billie Eilish - Topic" } }],
      },
      "playlistItems?": {
        nextPageToken: "next",
        items: [
          {
            snippet: {
              title: "Rick Astley - Never Gonna Give You Up (Official Video)",
              videoOwnerChannelTitle: "RickAstleyVEVO",
            },
          },
          { snippet: { title: "Deleted video" } },
          { snippet: { title: "Instrumental", videoOwnerChannelTitle: "VEVO" } },
          null,
        ],
      },
      "v3/playlists?": { items: [{ snippet: { title: "My Mix" } }] },
    });

    await expect(readYouTubePlaylist(web, "key", LINK)).resolves.toEqual({
      name: "My Mix",
      songs: [
        { artist: "Rick Astley", title: "Never Gonna Give You Up", album: null },
        { artist: "Billie Eilish", title: "Bad Guy", album: null },
      ],
      skipped: 3,
    });
  });

  it("reads a playlist named by its id, keeping what was read where a later page fails", async () => {
    let asked = 0;
    const web = aWebThatAnswers({});

    web.json.mockImplementation(() => {
      asked += 1;

      return Promise.resolve(
        asked === 1
          ? {
              nextPageToken: "more",
              items: [{ snippet: { title: "Song", videoOwnerChannelTitle: "Band" } }],
            }
          : null,
      );
    });

    await expect(readYouTubePlaylist(web, "key", "PLabc123")).resolves.toEqual({
      name: null,
      songs: [{ artist: "Band", title: "Song", album: null }],
      skipped: 0,
    });
  });

  it("reads nothing of a link that is not a playlist, or one YouTube will not read", async () => {
    await expect(readYouTubePlaylist(aWebThatAnswers({}), "key", "nonsense")).resolves.toBeNull();
    await expect(readYouTubePlaylist(aWebThatAnswers({}), "key", LINK)).resolves.toBeNull();
  });
});
