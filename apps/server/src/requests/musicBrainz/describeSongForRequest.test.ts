import { describe, expect, it, vi } from "vitest";
import { describeSongForRequest } from "@ValenceServer/requests/musicBrainz/describeSongForRequest";
import type { AlbumTrack, RequestCatalogue } from "@ValenceContracts/schemas/MediaRequest";
import type { JsonValue } from "@ValenceContracts/schemas/JsonValue";
import type { MusicWeb } from "@ValenceServer/music/web/createMusicWeb";

const HOMOGENIC = "6ba7b810-9dad-11d1-80b4-00c04fd430c8";

const JOGA = "1c3b8e0f-5a5d-4c1e-9d6a-2b7f0e3a4c51";

const HUNTER = "2d4c9f1a-6b6e-4d2f-8e7b-3c8a1f4b5d62";

const BONUS = "3e5daf2b-7c7f-4e3a-9f8c-4d9b2a5c6e73";

const GROUP = {
  id: HOMOGENIC,
  title: "Homogenic",
  "primary-type": "Album",
  "secondary-types": [],
  "first-release-date": "1997-09-22",
  "artist-credit": [{ name: "Björk", joinphrase: "" }],
};

const RELEASES = {
  "release-count": 1,
  releases: [
    {
      id: "homogenic-cd",
      "release-group": { id: HOMOGENIC },
      media: [
        {
          "track-count": 2,
          tracks: [
            { title: "Hunter", length: 255_000, recording: { id: HUNTER } },
            { title: "Jóga", length: 305_000, recording: { id: JOGA } },
          ],
        },
      ],
    },
  ],
};

const RECORDINGS = {
  recordings: [
    {
      id: JOGA,
      title: "Jóga",
      "artist-credit": [{ name: "Björk", joinphrase: "" }],
      releases: [
        {
          id: "homogenic-cd",
          status: "Official",
          "release-group": {
            id: HOMOGENIC,
            title: "Homogenic",
            "primary-type": "Album",
            "secondary-types": [],
          },
        },
      ],
    },
  ],
};

/**
 * A way out to the web that answers MusicBrainz about Homogenic and its songs.
 */
const aWeb = () =>
  ({
    json: vi.fn((url: string): Promise<JsonValue | null> =>
      Promise.resolve(
        url.includes("/release-group/")
          ? GROUP
          : url.includes("/release?")
            ? RELEASES
            : url.includes("/recording/")
              ? RECORDINGS
              : null,
      ),
    ),
    bytes: vi.fn(),
    text: vi.fn(),
  }) satisfies MusicWeb;

/**
 * Homogenic as a request reads it, with the tracks given.
 */
const anAlbum = (tracks: AlbumTrack[] | undefined): RequestCatalogue => ({
  title: "Homogenic",
  year: 1997,
  aliases: [],
  overview: null,
  posterUrl: null,
  runtimeMinutes: null,
  releaseDates: { theatrical: null, digital: null, physical: null },
  episodes: [],
  isEnded: false,
  artist: "Björk",
  albums: [
    {
      id: HOMOGENIC,
      title: "Homogenic",
      type: "album",
      firstReleased: null,
      ...(tracks === undefined ? {} : { tracks }),
    },
  ],
});

const SONG = {
  recordingId: JOGA,
  albumMusicBrainzId: HOMOGENIC,
  album: "Homogenic",
  place: 2,
  disc: null,
};

describe("describeSongForRequest", () => {
  it("describes a song by its recording and album, under the album’s cover and year", async () => {
    expect(
      await describeSongForRequest(aWeb(), { musicBrainzId: JOGA, albumMusicBrainzId: HOMOGENIC }),
    ).toMatchObject({ title: "Jóga", year: 1997, artist: "Björk", song: SONG });
  });

  it("finds a song by its title on an album", async () => {
    expect(
      await describeSongForRequest(aWeb(), {
        albumMusicBrainzId: HOMOGENIC,
        named: { title: "joga", artist: "Björk", album: "Homogenic", releaseId: null },
      }),
    ).toMatchObject({ title: "Jóga", song: SONG });
  });

  it("finds a song another service named", async () => {
    const web = aWeb();

    expect(
      await describeSongForRequest(web, {
        named: { title: "Jóga", artist: "Björk", album: null, releaseId: null },
      }),
    ).toMatchObject({ title: "Jóga", song: SONG });
    expect(web.json.mock.calls[0]?.[0]).toContain("/ws/2/recording/");
  });

  it("describes a song already asked for again by the album it keeps", async () => {
    expect(await describeSongForRequest(aWeb(), { musicBrainzId: JOGA, song: SONG })).toMatchObject(
      { title: "Jóga", song: SONG },
    );
  });

  it("reads its album the way it is told, so albums read can be kept", async () => {
    const web = aWeb();
    const readAlbum = vi.fn(() => Promise.resolve(null));

    expect(
      await describeSongForRequest(
        web,
        { musicBrainzId: JOGA, albumMusicBrainzId: HOMOGENIC },
        readAlbum,
      ),
    ).toBeNull();
    expect(readAlbum).toHaveBeenCalledWith(HOMOGENIC);
    expect(web.json).not.toHaveBeenCalled();
  });

  it("gives the disc a song is on where its album has more than one", async () => {
    const readAlbum = vi.fn(() =>
      Promise.resolve(
        anAlbum([
          { title: "Hunter", seconds: 255, recordingId: HUNTER, place: 1, disc: 1 },
          { title: "Jóga", seconds: 305, recordingId: JOGA, place: 1, disc: 2 },
        ]),
      ),
    );

    expect(
      await describeSongForRequest(
        aWeb(),
        { musicBrainzId: JOGA, albumMusicBrainzId: HOMOGENIC },
        readAlbum,
      ),
    ).toMatchObject({ song: { ...SONG, place: 1, disc: 2 } });
  });

  it("gives no disc to a song of a one-disc standard edition, and the deluxe’s to a bonus track", async () => {
    const readAlbum = vi.fn(() =>
      Promise.resolve(
        anAlbum([
          { title: "Hunter", seconds: 255, recordingId: HUNTER, place: 1, disc: null },
          { title: "Jóga", seconds: 305, recordingId: JOGA, place: 2, disc: null },
          { title: "Jóga (Live)", seconds: 310, recordingId: BONUS, place: 1, disc: 2 },
        ]),
      ),
    );

    expect(
      await describeSongForRequest(
        aWeb(),
        { musicBrainzId: JOGA, albumMusicBrainzId: HOMOGENIC },
        readAlbum,
      ),
    ).toMatchObject({ song: SONG });
    expect(
      await describeSongForRequest(
        aWeb(),
        { musicBrainzId: BONUS, albumMusicBrainzId: HOMOGENIC },
        readAlbum,
      ),
    ).toMatchObject({
      title: "Jóga (Live)",
      song: { ...SONG, recordingId: BONUS, place: 1, disc: 2 },
    });
  });

  it("gives no disc to a track that names none", async () => {
    const readAlbum = vi.fn(() =>
      Promise.resolve(
        anAlbum([
          { title: "Hunter", seconds: 255, recordingId: HUNTER, place: 1 },
          { title: "Jóga", seconds: 305, recordingId: JOGA, place: 2 },
        ]),
      ),
    );

    expect(
      await describeSongForRequest(
        aWeb(),
        { musicBrainzId: JOGA, albumMusicBrainzId: HOMOGENIC },
        readAlbum,
      ),
    ).toMatchObject({ song: SONG });
  });

  it("knows nothing of a song on an album with no tracklist", async () => {
    expect(
      await describeSongForRequest(
        aWeb(),
        { musicBrainzId: JOGA, albumMusicBrainzId: HOMOGENIC },
        vi.fn(() => Promise.resolve(anAlbum(undefined))),
      ),
    ).toBeNull();
  });

  it("knows nothing of a song not on the album", async () => {
    expect(
      await describeSongForRequest(aWeb(), {
        albumMusicBrainzId: HOMOGENIC,
        named: { title: "Bachelorette", artist: "Björk", album: null, releaseId: null },
      }),
    ).toBeNull();
    expect(await describeSongForRequest(aWeb(), {})).toBeNull();
  });
});
