import { z } from 'zod';
import { nameKey } from '@ValenceServer/music/nameKey';
import type { DiskAnswers } from '@ValenceServer/sources/createDiskAnswers';

type AppleTold = {
  learnArtist: (name: string, appleArtistId: string) => void;
  artistIdOf: (name: string) => string | null;
  learnAlbum: (appleAlbumId: string, album: { title: string; artist: string }) => void;
  albumOf: (appleAlbumId: string) => { title: string; artist: string } | null;
  learnSong: (song: { title: string; artist: string }, appleSongId: string, store: string) => void;
  songOf: (song: { title: string; artist: string }) => AppleSong | null;
};

type AppleSong = { id: string; store: string };

const MOST_HELD = 20_000;

const SAVED_AFTER_MS = 5000;

const KEPT_FOR_MS = 30 * 24 * 60 * 60 * 1000;

const SAVED_AS = 'apple-told:artists';

const SavedSchema = z.record(z.string(), z.string().regex(/^\d{1,15}$/u));

const SONGS_SAVED_AS = 'apple-told:songs';

const SONG = /^([a-z]{2}):(\d{1,15})$/u;

const SavedSongsSchema = z.record(z.string(), z.string().regex(SONG));

const songKey = (song: { title: string; artist: string }): string =>
  `${nameKey(song.artist)}\n${nameKey(song.title)}`;

/**
 * Remembers what Apple's own lists have said in passing — each charted or playlisted artist's Apple
 * id, each charted album's title and artist, and each playlisted song's Apple id with the store it
 * is in — so finding one of them again asks Apple nothing, or asks its page directly rather than
 * searching for it by name; the oldest is let go once there are too many. The artists' and songs'
 * ids are kept on disk too, so a restart does not send the server back to searching for them.
 *
 * @param answers - Where on disk to keep the artists' and songs' ids, if anywhere.
 * @returns A way to learn and recall them.
 */
const createAppleTold = (answers: DiskAnswers | null = null): AppleTold => {
  const artists = new Map<string, string>();
  const albums = new Map<string, { title: string; artist: string }>();
  const songs = new Map<string, string>();
  let saving: ReturnType<typeof setTimeout> | null = null;

  const save = () => {
    if (answers === null || saving !== null) {
      return;
    }

    saving = setTimeout(() => {
      saving = null;
      void answers.write(SAVED_AS, Object.fromEntries(artists)).catch(() => undefined);
      void answers.write(SONGS_SAVED_AS, Object.fromEntries(songs)).catch(() => undefined);
    }, SAVED_AFTER_MS);
    saving.unref();
  };

  void answers
    ?.read(SONGS_SAVED_AS, KEPT_FOR_MS)
    .then((saved) => {
      const read = SavedSongsSchema.safeParse(saved);

      for (const [key, song] of read.success ? Object.entries(read.data) : []) {
        if (!songs.has(key)) {
          songs.set(key, song);
        }
      }
    })
    .catch(() => undefined);

  void answers
    ?.read(SAVED_AS, KEPT_FOR_MS)
    .then((saved) => {
      const read = SavedSchema.safeParse(saved);

      for (const [name, id] of read.success ? Object.entries(read.data) : []) {
        if (!artists.has(name)) {
          artists.set(name, id);
        }
      }
    })
    .catch(() => undefined);

  const hold = <Value>(map: Map<string, Value>, key: string, value: Value) => {
    map.delete(key);
    map.set(key, value);

    if (map.size > MOST_HELD) {
      const [oldest] = map.keys();

      if (oldest !== undefined) {
        map.delete(oldest);
      }
    }
  };

  return {
    learnArtist: (name, appleArtistId) => {
      if (/^\d{1,15}$/u.test(appleArtistId) && name.trim() !== '') {
        hold(artists, nameKey(name), appleArtistId);
        save();
      }
    },
    artistIdOf: (name) => artists.get(nameKey(name)) ?? null,
    learnAlbum: (appleAlbumId, album) => {
      if (/^\d{1,15}$/u.test(appleAlbumId) && album.title.trim() !== '') {
        hold(albums, appleAlbumId, album);
      }
    },
    albumOf: (appleAlbumId) => albums.get(appleAlbumId) ?? null,
    learnSong: (song, appleSongId, store) => {
      const told = `${store.toLowerCase()}:${appleSongId}`;

      if (SONG.test(told) && song.title.trim() !== '' && song.artist.trim() !== '') {
        hold(songs, songKey(song), told);
        save();
      }
    },
    songOf: (song) => {
      const told = SONG.exec(songs.get(songKey(song)) ?? '');

      return told?.[1] === undefined || told[2] === undefined
        ? null
        : { store: told[1], id: told[2] };
    },
  };
};

export type { AppleSong, AppleTold };

export { createAppleTold };
