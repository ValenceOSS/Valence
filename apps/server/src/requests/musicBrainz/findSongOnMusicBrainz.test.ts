import { describe, expect, it, vi } from "vitest";
import { findSongOnMusicBrainz } from "@ValenceServer/requests/musicBrainz/findSongOnMusicBrainz";
import type { JsonValue } from "@ValenceContracts/schemas/JsonValue";
import type { MusicWeb } from "@ValenceServer/music/web/createMusicWeb";

const ALBUM = "3c3d8f5c-0000-4000-8000-000000000001";

const SINGLE = "3c3d8f5c-0000-4000-8000-000000000002";

const BEST_OF = "3c3d8f5c-0000-4000-8000-000000000003";

/**
 * A release of a recording, in a release group of the kind given.
 */
const aRelease = (
  id: string,
  group: string,
  title: string,
  type: string,
  secondary: string[] = [],
  status = "Official",
) => ({
  id,
  status,
  "release-group": { id: group, title, "primary-type": type, "secondary-types": secondary },
});

const JOGA = {
  id: "recording-joga",
  title: "Jóga",
  "artist-credit": [{ name: "Björk", joinphrase: "" }],
  releases: [
    aRelease("best-of", BEST_OF, "Greatest Hits", "Album", ["Compilation"]),
    aRelease("single", SINGLE, "Jóga", "Single"),
    aRelease("homogenic", ALBUM, "Homogenic", "Album"),
  ],
};

/**
 * A way out to the web that answers a search with the recordings given.
 */
const aWeb = (recordings: readonly JsonValue[]) =>
  ({
    json: vi.fn(() => Promise.resolve<JsonValue | null>({ recordings: [...recordings] })),
    bytes: vi.fn(),
    text: vi.fn(),
  }) satisfies MusicWeb;

describe("findSongOnMusicBrainz", () => {
  it("finds the recording and the album it is best known from", async () => {
    const web = aWeb([JOGA]);

    expect(
      await findSongOnMusicBrainz(web, {
        title: "Jóga",
        artist: "Björk",
        album: null,
        releaseId: null,
      }),
    ).toEqual({ recordingId: "recording-joga", albumMusicBrainzId: ALBUM });
    expect(web.json.mock.calls[0]).toEqual([
      expect.stringContaining("/ws/2/recording/?query=recording%3A%22J%C3%B3ga%22"),
    ]);
  });

  it("files it under the release or album the playlist named", async () => {
    const web = aWeb([JOGA]);

    expect(
      await findSongOnMusicBrainz(web, {
        title: "Jóga",
        artist: "Björk",
        album: null,
        releaseId: "single",
      }),
    ).toMatchObject({ albumMusicBrainzId: SINGLE });
    expect(
      await findSongOnMusicBrainz(web, {
        title: "Jóga",
        artist: "Björk",
        album: "Greatest Hits",
        releaseId: null,
      }),
    ).toMatchObject({ albumMusicBrainzId: BEST_OF });
  });

  it("takes no recording of another title or by another artist", async () => {
    const web = aWeb([
      { ...JOGA, title: "Bachelorette" },
      { ...JOGA, "artist-credit": [{ name: "Sigur Rós", joinphrase: "" }] },
    ]);

    expect(
      await findSongOnMusicBrainz(web, {
        title: "Jóga",
        artist: "Björk",
        album: null,
        releaseId: null,
      }),
    ).toBeNull();
  });

  it("counts only official releases, so a bootleg album never outranks the real one", async () => {
    const bootleg = "3c3d8f5c-0000-4000-8000-000000000004";
    const web = aWeb([
      {
        ...JOGA,
        releases: [
          aRelease("bootleg", bootleg, "Live Somewhere", "Album", [], "Bootleg"),
          aRelease("single", SINGLE, "Jóga", "Single"),
        ],
      },
    ]);

    expect(
      await findSongOnMusicBrainz(web, {
        title: "Jóga",
        artist: "Björk",
        album: null,
        releaseId: null,
      }),
    ).toEqual({ recordingId: "recording-joga", albumMusicBrainzId: SINGLE });
  });

  it("takes the recording titled as asked over another version of it on the same album", async () => {
    const web = aWeb([
      { ...JOGA, id: "recording-live", title: "Jóga (Live)" },
      {
        ...JOGA,
        id: "recording-rare",
        releases: [aRelease("homogenic", ALBUM, "Homogenic", "Album")],
      },
      JOGA,
    ]);

    expect(
      await findSongOnMusicBrainz(web, {
        title: "Jóga",
        artist: "Björk",
        album: "Homogenic",
        releaseId: null,
      }),
    ).toEqual({ recordingId: "recording-joga", albumMusicBrainzId: ALBUM });
  });

  it("looks on the album named first, then among official releases, past a page of bootlegs", async () => {
    const bootleg = {
      ...JOGA,
      id: "recording-live",
      releases: [aRelease("live", BEST_OF, "Live Somewhere", "Album", [], "Bootleg")],
    };
    const asked: string[] = [];
    const web = {
      json: vi.fn((url: string) => {
        asked.push(decodeURIComponent(url));

        return Promise.resolve<JsonValue | null>({
          recordings:
            url.includes("status%3Aofficial") && !url.includes("release%3A") ? [JOGA] : [bootleg],
        });
      }),
      bytes: vi.fn(),
      text: vi.fn(),
    } satisfies MusicWeb;

    expect(
      await findSongOnMusicBrainz(web, {
        title: "Jóga",
        artist: "Björk",
        album: "Homogenic",
        releaseId: null,
      }),
    ).toEqual({ recordingId: "recording-joga", albumMusicBrainzId: ALBUM });
    expect(asked).toHaveLength(2);
    expect(asked[0]).toContain('AND release:"Homogenic" AND status:official');
    expect(asked[1]).toContain('artist:"Björk" AND status:official');
  });

  it("asks only once where the first search finds it", async () => {
    const web = aWeb([JOGA]);

    await findSongOnMusicBrainz(web, {
      title: "Jóga",
      artist: "Björk",
      album: null,
      releaseId: null,
    });

    expect(web.json).toHaveBeenCalledOnce();
  });

  it("finds nothing where MusicBrainz cannot be asked", async () => {
    const web = { json: vi.fn(() => Promise.resolve(null)), bytes: vi.fn(), text: vi.fn() };

    expect(
      await findSongOnMusicBrainz(web, {
        title: "Jóga",
        artist: "Björk",
        album: null,
        releaseId: null,
      }),
    ).toBeNull();
  });
});
