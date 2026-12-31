import { describe, expect, it } from "vitest";
import { aWebThatAnswers } from "@ValenceServer/testing/aWebThatAnswers";
import { readListenBrainzPlaylists } from "@ValenceServer/playlists/import/readListenBrainzPlaylists";

describe("readListenBrainzPlaylists", () => {
  it("lists the playlists somebody made and those made for them", async () => {
    const web = aWebThatAnswers({
      "/playlists/createdfor?": {
        playlists: [
          {
            playlist: { identifier: "https://listenbrainz.org/playlist/m1/", title: "Weekly Jams" },
          },
        ],
      },
      "/playlists?": {
        playlists: [
          { playlist: { identifier: "https://listenbrainz.org/playlist/p1", title: "Mine" } },
          null,
        ],
      },
    });

    await expect(readListenBrainzPlaylists(web, "someone")).resolves.toEqual([
      { id: "p1", title: "Mine", isMadeForYou: false },
      { id: "m1", title: "Weekly Jams", isMadeForYou: true },
    ]);
  });

  it("lists nothing where ListenBrainz does not answer", async () => {
    await expect(readListenBrainzPlaylists(aWebThatAnswers({}), "someone")).resolves.toEqual([]);
  });
});
