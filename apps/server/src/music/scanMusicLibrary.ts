import { splitArtists } from "@ValenceServer/music/splitArtists";
import type { ArtistSeparators } from "@ValenceContracts/schemas/ArtistSeparators";
import type { UnreadableExplainer } from "@ValenceServer/library/unreadable/UnreadableExplainer";
import { reasonOfAudioFailure } from "@ValenceServer/library/unreadable/reasonOfAudioFailure";
import { reportUnreadablePaths } from "@ValenceServer/library/unreadable/reportUnreadablePaths";
import { underAnyOf } from "@ValenceServer/library/underAnyOf";
import { partsOfCollaboration } from "@ValenceCore/functions/partsOfCollaboration";
import { partsOfCredit } from "@ValenceCore/functions/partsOfCredit";
import type { TrackLoudness } from "@ValenceContracts/schemas/Music";
import { toMessage } from "@ValenceI18n/toMessage";
import type { Message } from "@ValenceI18n/MessageSchema";
import { basename, dirname } from "node:path";
import { isAudioFile } from "@ValenceServer/music/isAudioFile";
import { hasRealWords } from "@ValenceServer/music/hasRealWords";
import { nameKey } from "@ValenceServer/music/nameKey";
import { isVariousArtists, VARIOUS_ARTISTS } from "@ValenceServer/music/isVariousArtists";
import type { ScanResult } from "@ValenceContracts/schemas/Library";
import type { TrackPicture, TrackTags } from "@ValenceServer/music/TrackTags";

type ScanFindings = {
  files: ScannedFile[];
  unreadable: string[];
  leftOut?: string[];
};

const KEPT_MISSING_FOR_MS = 30 * 24 * 60 * 60 * 1000;

type ScannedFile = {
  path: string;
  sizeBytes: number;
  modifiedAtMs: number;
};

type StoredTrack = ScannedFile & {
  lyricsModifiedAtMs: number | null;
  missingSince?: Date | null;
  excludedAt?: Date | null;
};

type ArtworkSource = { picture: TrackPicture } | { path: string } | { bytes: Uint8Array };

type MusicFileSystem = UnreadableExplainer & {
  listFiles: (root: string) => Promise<ScanFindings>;
  readTags: (path: string) => Promise<TrackTags | null>;
  readSidecarLyrics: (path: string) => Promise<string | null>;
  findFolderArt: (folder: string) => Promise<string | null>;
  findArtistImage: (albumFolder: string) => Promise<string | null>;
};

type KeptArtist = { id: string; hasImage: boolean };

type KeptAlbum = { id: string; hasArtwork: boolean; isCorrected: boolean };

type AlbumRow = {
  libraryId: string;
  artistId: string;
  title: string;
  year: number | null;
  genres: string[];
  isCompilation: boolean;
  musicbrainzId: string | null;
  releaseGroupMusicbrainzId: string | null;
};

type TrackRow = {
  libraryId: string;
  albumId: string;
  artistIds: string[];
  path: string;
  sizeBytes: number;
  modifiedAtMs: number;
  title: string;
  year: number | null;
  genres: string[];
  durationSeconds: number;
  container: string;
  codec: string;
  isLossless: boolean;
  isExplicit: boolean;
  bitDepth: number | null;
  sampleRate: number | null;
  bitrateKbps: number | null;
  discNumber: number | null;
  trackNumber: number | null;
  lyrics: string | null;
  lyricsModifiedAtMs: number | null;
  loudness: TrackLoudness | null;
};

type MusicStore = {
  listStored: (libraryId: string) => Promise<StoredTrack[]>;
  keepArtist: (
    libraryId: string,
    name: string,
    musicbrainzId: string | null,
  ) => Promise<KeptArtist>;
  keepAlbum: (row: AlbumRow) => Promise<KeptAlbum>;
  keepTrack: (row: TrackRow) => Promise<void>;
  forgetMissingArtwork?: (libraryId: string) => Promise<string[]>;
  setAlbumArtwork: (albumId: string, path: string) => Promise<void>;
  setArtistImage: (artistId: string, path: string) => Promise<void>;
  removeByPaths: (libraryId: string, paths: string[]) => Promise<number>;
  setAside?: (libraryId: string, paths: string[], now: Date) => Promise<void>;
  markFound?: (libraryId: string, paths: string[]) => Promise<void>;
  listMissingSince?: (libraryId: string, before: Date) => Promise<string[]>;
  prune: (libraryId: string) => Promise<void>;
  markScanned: (libraryId: string) => Promise<void>;
};

type MusicArtwork = {
  keep: (
    kind: "album" | "artist" | "banner",
    id: string,
    source: ArtworkSource,
  ) => Promise<string | null>;
  isKept: (path: string) => Promise<boolean>;
};

type ScanMusicLibraryOptions = {
  libraryId: string;
  root: string;
  files: MusicFileSystem;
  store: MusicStore;
  artwork: MusicArtwork;
  force?: boolean;
  isPartial?: boolean;
  splitsArtistsOn?: ArtistSeparators;
  onProblem?: (path: string, reason: Message) => void;
  onProgress?: (processed: number, total: number) => void;
  isCancelled?: () => boolean;
};

const LYRIC_FILE = /\.(lrc|txt)$/i;

// oxlint-disable-next-line valence/no-hard-coded-strings -- stored as an artist's name and matched against file tags
const UNKNOWN_ARTIST = "Unknown Artist";

/**
 * A file's path without its extension, which is what a track and the lyrics beside it share.
 *
 * @param path - The file.
 * @returns The path it is named from.
 */
const stemOf = (path: string): string => path.replace(/\.[^./]+$/, "");

/**
 * The MusicBrainz id tagged for one of the artists a credit names, where the ids can be told
 * apart: one id per name, in the same order. A credit read as one name with two ids, such as a
 * duet's "One & Another", is neither of them, so it gets none.
 *
 * @param names - The artists the credit names.
 * @param musicbrainzIds - The ids tagged beside it.
 * @param at - Which of the artists.
 * @returns That artist's id, or nothing.
 */
const musicbrainzIdOf = (
  names: readonly string[],
  musicbrainzIds: readonly string[],
  at: number,
): string | null => (names.length === musicbrainzIds.length ? (musicbrainzIds[at] ?? null) : null);

/**
 * Reads a library of music into artists, albums and tracks.
 *
 * Shaped like the scans that read films and books, and skipping in the same way: a file whose size
 * and time are what they were last time is left alone. The exception is a record whose cover or artist picture
 * has gone from the cache it was kept in: its tracks are read again, so a scan puts back what a
 * cleared cache took, rather than leaving a blank tile nothing would ever fill. What a track is comes from its tags rather
 * than its path — artist, album, disc and track number are all there, and more reliably than any
 * folder convention — with the folder standing in for an album's name only where no tag names one.
 *
 * An album belongs to its album artist, or to "Various Artists" where it is marked a compilation or
 * credited to many artists under any of the usual spellings, so a record with a guest on every
 * track is still one record. Each track then links to every artist it credits, which is what puts a
 * guest verse on the guest's page too. A MusicBrainz id goes with the artist it was tagged for, so
 * the same artist credited under another name is still found as one.
 *
 * An album's artwork is read once a scan: the front cover inside the first track that has one, then
 * a cover image in the album's folder. An artist's picture comes from an image beside their albums,
 * which is where every library manager puts one. Lyrics come from the tags, or from an `.lrc` or
 * `.txt` beside the track — and a lyrics file dropped in, changed or taken away later is noticed on
 * the next scan by its own time, since that is how lyrics usually arrive: after the music.
 *
 * A partial scan reads one folder of the library, such as an album just filed into it, and takes
 * away only what is gone from that folder — the rest of the library is not under it, not gone.
 *
 * A track whose file has gone is set aside as missing rather than removed, keeping its plays,
 * favourites and places in playlists, and comes back as it was if the file does. It is removed once
 * it has been missing for 30 days, by a scan of the whole library; one an administrator left out is
 * removed at once.
 *
 * A file that cannot be read, or that is read but cannot be kept, is skipped with why, in the
 * reader's or the database's own words, rather than ending the scan for every file after it.
 *
 * @param options - The library, where it is, what to read it with, and where to put it.
 * @returns What the scan changed.
 */
const scanMusicLibrary = async (options: ScanMusicLibraryOptions): Promise<ScanResult> => {
  const {
    libraryId,
    root,
    files,
    store,
    artwork,
    force = false,
    isPartial = false,
    splitsArtistsOn = "listed",
    onProblem,
    onProgress,
    isCancelled,
  } = options;

  const walked = await files.listFiles(root);

  await reportUnreadablePaths(walked.unreadable, files.problemOfUnreadablePath, onProblem);
  const everything = walked.files;
  const found = everything.filter((file) => isAudioFile(file.path));
  const stored = new Map((await store.listStored(libraryId)).map((row) => [row.path, row]));
  const lyricFiles = new Map(
    everything
      .filter((file) => LYRIC_FILE.test(file.path))
      .map((file) => [stemOf(file.path), file.modifiedAtMs]),
  );

  const unpictured = new Set(
    force || isPartial ? [] : ((await store.forgetMissingArtwork?.(libraryId)) ?? []),
  );

  const changed = found.filter((file) => {
    const already = stored.get(file.path);

    if ((already?.excludedAt ?? null) !== null) {
      return false;
    }

    return (
      force ||
      unpictured.has(file.path) ||
      already === undefined ||
      already.sizeBytes !== file.sizeBytes ||
      already.modifiedAtMs !== file.modifiedAtMs ||
      already.lyricsModifiedAtMs !== (lyricFiles.get(stemOf(file.path)) ?? null)
    );
  });

  const artists = new Map<string, KeptArtist>();
  const identified = new Map<string, KeptArtist>();
  const pictured = new Set<string>();
  const dressed = new Set<string>();
  let added = 0;
  let updated = 0;
  let failed = 0;
  let processed = 0;

  const artistNamed = async (name: string, musicbrainzId: string | null): Promise<KeptArtist> => {
    const key = nameKey(name);
    const identity = musicbrainzId === null ? null : `${musicbrainzId} ${key}`;
    const known = identity === null ? artists.get(key) : identified.get(identity);

    if (known !== undefined) {
      return known;
    }

    const kept = await store.keepArtist(libraryId, name, musicbrainzId);

    artists.set(key, kept);

    if (identity !== null) {
      identified.set(identity, kept);
    }

    return kept;
  };

  for (const file of changed) {
    if (isCancelled?.() === true) {
      break;
    }

    processed += 1;
    onProgress?.(processed, changed.length);

    let read: { tags: TrackTags | null; error: Error | null };

    try {
      read = { tags: await files.readTags(file.path), error: null };
    } catch (error) {
      read = { tags: null, error: error instanceof Error ? error : new Error(String(error)) };
    }

    const tags =
      read.tags === null || splitsArtistsOn === "listed"
        ? read.tags
        : {
            ...read.tags,
            artists: splitArtists(read.tags.artists, splitsArtistsOn),
            albumArtists: splitArtists(read.tags.albumArtists, splitsArtistsOn),
          };

    if (tags === null) {
      failed += 1;
      onProblem?.(
        file.path,
        (await files.accessProblemOf?.(file.path)) ??
          (read.error === null
            ? toMessage("server.music.couldNotReadTrack")
            : reasonOfAudioFailure(file.path, read.error)),
      );

      continue;
    }

    try {
      const folder = dirname(file.path);
      const hasAlbumArtist = tags.albumArtists.length > 0;
      const albumCredit = hasAlbumArtist ? tags.albumArtists : tags.artists;
      const albumCreditIds = hasAlbumArtist
        ? tags.albumArtistMusicbrainzIds
        : tags.artistMusicbrainzIds;
      const isCompilation =
        tags.isCompilation ||
        (albumCredit[0] !== undefined &&
          isVariousArtists(albumCredit[0], musicbrainzIdOf(albumCredit, albumCreditIds, 0)));
      const tagged = isCompilation ? VARIOUS_ARTISTS : (albumCredit[0] ?? UNKNOWN_ARTIST);
      const together = isCompilation
        ? null
        : partsOfCollaboration(tagged, basename(dirname(folder)));
      const albumArtistName = together?.[0] ?? tagged;
      const creditNames = together === null ? albumCredit : partsOfCredit(tagged);
      const albumArtist = await artistNamed(
        albumArtistName,
        isCompilation
          ? null
          : musicbrainzIdOf(
              creditNames,
              albumCreditIds,
              Math.max(creditNames.indexOf(albumArtistName), 0),
            ),
      );

      const album = await store.keepAlbum({
        libraryId,
        artistId: albumArtist.id,
        title: tags.album ?? basename(folder),
        year: tags.year,
        genres: tags.genres,
        isCompilation,
        musicbrainzId: tags.albumMusicbrainzId,
        releaseGroupMusicbrainzId: tags.releaseGroupMusicbrainzId,
      });

      const credited =
        together === null
          ? tags.artists.length === 0
            ? [albumArtistName]
            : tags.artists
          : [...new Set([...together, ...tags.artists.filter((name) => name !== tagged)])];
      const artistIds = new Set<string>();

      for (const [at, name] of credited.entries()) {
        const musicbrainzId =
          together === null && tags.artists.length > 0
            ? musicbrainzIdOf(credited, tags.artistMusicbrainzIds, at)
            : null;
        const kept = isVariousArtists(name, musicbrainzId)
          ? await artistNamed(VARIOUS_ARTISTS, null)
          : await artistNamed(name, musicbrainzId);

        artistIds.add(kept.id);
      }

      const worthKeeping = (words: string | null): string | null =>
        words !== null && hasRealWords(words) ? words : null;
      const lyrics =
        worthKeeping(tags.lyrics) ??
        worthKeeping(await files.readSidecarLyrics(file.path).catch(() => null));

      await store.keepTrack({
        libraryId,
        albumId: album.id,
        artistIds: [...artistIds],
        path: file.path,
        sizeBytes: file.sizeBytes,
        modifiedAtMs: file.modifiedAtMs,
        title: tags.title,
        year: tags.year,
        genres: tags.genres,
        durationSeconds: tags.durationSeconds,
        container: tags.container,
        codec: tags.codec,
        isLossless: tags.isLossless,
        isExplicit: tags.isExplicit,
        bitDepth: tags.bitDepth,
        sampleRate: tags.sampleRate,
        bitrateKbps: tags.bitrateKbps,
        discNumber: tags.discNumber,
        trackNumber: tags.trackNumber,
        lyrics,
        lyricsModifiedAtMs: lyricFiles.get(stemOf(file.path)) ?? null,
        loudness: tags.loudness,
      });

      if (!pictured.has(album.id) && !album.isCorrected && (force || !album.hasArtwork)) {
        const folderArt =
          tags.picture === null ? await files.findFolderArt(folder).catch(() => null) : null;
        const source: ArtworkSource | null =
          tags.picture === null
            ? folderArt === null
              ? null
              : { path: folderArt }
            : { picture: tags.picture };
        const kept = source === null ? null : await artwork.keep("album", album.id, source);

        if (kept !== null) {
          pictured.add(album.id);
          await store.setAlbumArtwork(album.id, kept);
        }
      }

      if (!dressed.has(albumArtist.id) && (force || !albumArtist.hasImage)) {
        dressed.add(albumArtist.id);

        const image = await files.findArtistImage(folder).catch(() => null);
        const kept =
          image === null ? null : await artwork.keep("artist", albumArtist.id, { path: image });

        if (kept !== null) {
          await store.setArtistImage(albumArtist.id, kept);
        }
      }

      if (stored.has(file.path)) {
        updated += 1;
      } else {
        added += 1;
      }
    } catch (error) {
      failed += 1;
      onProblem?.(
        file.path,
        toMessage("server.music.couldNotKeepTrack", {
          reason: error instanceof Error ? error.message : String(error),
        }),
      );
    }
  }

  const present = new Set(found.map((file) => file.path));
  const within = `${root.replace(/\/+$/, "")}/`;
  const isUnreadable = underAnyOf(walked.unreadable);
  const gone = [...stored.keys()].filter(
    (path) => !present.has(path) && !isUnreadable(path) && (!isPartial || path.startsWith(within)),
  );
  const hasVanished = found.length === 0 && gone.length > 0;

  if (hasVanished) {
    onProblem?.(root, toMessage("server.library.scanLibrary.nothingWasFoundWhereThisLibrary"));
  }

  const now = new Date();
  const returned = found
    .filter((file) => (stored.get(file.path)?.missingSince ?? null) !== null)
    .map((file) => file.path);

  if (returned.length > 0) {
    await store.markFound?.(libraryId, returned);
  }

  const leftOut = new Set(walked.leftOut ?? []);
  const goneForNow =
    hasVanished || store.setAside === undefined ? [] : gone.filter((path) => !leftOut.has(path));
  const newlyMissing = goneForNow.filter(
    (path) => (stored.get(path)?.missingSince ?? null) === null,
  );

  if (goneForNow.length > 0) {
    await store.setAside?.(libraryId, goneForNow, now);
  }

  const expired =
    store.listMissingSince === undefined || isPartial || hasVanished
      ? []
      : (
          await store.listMissingSince(libraryId, new Date(now.getTime() - KEPT_MISSING_FOR_MS))
        ).filter((path) => !isUnreadable(path));
  const setAside = new Set(goneForNow);
  const leaving = hasVanished
    ? []
    : [...new Set([...gone.filter((path) => !setAside.has(path)), ...expired])];
  const removed = leaving.length === 0 ? 0 : await store.removeByPaths(libraryId, leaving);

  await store.prune(libraryId);

  if (!isPartial) {
    await store.markScanned(libraryId);
  }

  return {
    added,
    updated,
    removed,
    failed,
    missing: newlyMissing.length,
    returned: returned.length,
  };
};

export type {
  AlbumRow,
  ArtworkSource,
  KeptAlbum,
  KeptArtist,
  MusicArtwork,
  MusicFileSystem,
  MusicStore,
  ScannedFile,
  ScanMusicLibraryOptions,
  StoredTrack,
  TrackRow,
};

export { scanMusicLibrary };
