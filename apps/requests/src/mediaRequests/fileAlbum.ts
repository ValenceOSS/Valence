/* oxlint-disable valence/no-hard-coded-strings -- file and folder names on disk, which media servers read in English */
import { access, readdir, unlink } from 'node:fs/promises';
import { basename, dirname, extname, join } from 'node:path';
import { AUDIO_FILE_EXTENSIONS } from '@ValenceContracts/constants/AUDIO_FILE_EXTENSIONS';
import { albumFolderOf } from '@ValenceRequests/mediaRequests/albumFolderOf';
import { findDownloadedFiles } from '@ValenceRequests/mediaRequests/findDownloadedFiles';
import { partsOfCollaboration } from '@ValenceCore/functions/partsOfCollaboration';
import { isSameTitle } from '@ValenceRequests/mediaRequests/isSameTitle';
import { placeFile } from '@ValenceRequests/mediaRequests/placeFile';
import { readAudioTags } from '@ValenceRequests/mediaRequests/readAudioTags';
import { safeFileName } from '@ValenceCore/functions/safeFileName';
import { marksAnotherVersion } from '@ValenceCore/releases/marksAnotherVersion';
import { tagAsAsked } from '@ValenceRequests/mediaRequests/tagAsAsked';
import { withoutEditions } from '@ValenceRequests/mediaRequests/withoutEditions';
import type { AskedTags } from '@ValenceRequests/mediaRequests/AskedTags';
import type { AudioTags } from '@ValenceRequests/mediaRequests/AudioTags';
import type { DownloadedFile } from '@ValenceRequests/mediaRequests/findDownloadedFiles';
import type { MediaRequestRecord } from '@ValenceRequests/mediaRequests/MediaRequestRecord';
import type { RequestItemRecord } from '@ValenceRequests/mediaRequests/RequestItemRecord';

type Fileable = Pick<RequestItemRecord, 'id' | 'title' | 'airDate' | 'filePath' | 'heldQuality'> &
  Partial<Pick<RequestItemRecord, 'musicBrainzId'>>;

type TagTrack = (path: string, asked: AskedTags, isKeepingSource: boolean) => Promise<boolean>;

type Filed = {
  filed: ReadonlyMap<string, string>;
  missing: readonly string[];
  trackCounts: ReadonlyMap<string, number>;
};

type Track = { file: DownloadedFile; tags: AudioTags };

const COVER = /^(cover|folder|front|album)\.(jpe?g|png)$/i;

const LEADING_NUMBER = /^\s*(?:(\d{1,2})[-.])?(\d{1,3})\b[\s.\-_]*/;

/**
 * A file's extension, lower case and without its dot.
 *
 * @param name - The file's name.
 * @returns Its extension.
 */
const extensionOf = (name: string): string => extname(name).slice(1).toLowerCase();

/**
 * What most of an album's tracks say, where any say anything: the album's artist, title or year,
 * which a stray track tagged differently should not split in two.
 *
 * @param values - What each track says.
 * @returns The commonest, or null where none says.
 */
const commonest = <Value extends string | number>(
  values: readonly (Value | null)[],
): Value | null => {
  const counts = new Map<Value, number>();

  for (const value of values) {
    if (value !== null) {
      counts.set(value, (counts.get(value) ?? 0) + 1);
    }
  }

  return [...counts.entries()].toSorted((left, right) => right[1] - left[1])[0]?.[0] ?? null;
};

/**
 * Which of a download's tracks are one album's: those whose tags name it, whatever edition, or —
 * where none do, and it is the only album asked of the download, or nothing is tagged — every
 * track.
 *
 * @param item - The album.
 * @param tracks - The download's tracks.
 * @param isOnlyItem - Whether it is the only album asked of the download.
 * @returns Its tracks.
 */
const tracksOf = (item: Fileable, tracks: readonly Track[], isOnlyItem: boolean): Track[] => {
  const named = tracks.filter(
    (track) =>
      track.tags.album !== null &&
      (isSameTitle(track.tags.album, item.title) ||
        isSameTitle(track.tags.album.replace(/\s*[([][^()[\]]*[)\]]\s*$/, ''), item.title)),
  );

  if (named.length > 0) {
    return named;
  }

  return isOnlyItem || tracks.every((track) => track.tags.album === null) ? [...tracks] : [];
};

/**
 * A track's name in its album's folder: its place on the album, the disc first where there is more
 * than one, then its title — read from its tags, or from its file's name where they say nothing.
 *
 * @param track - The track.
 * @param isOnDiscs - Whether the album spans more than one disc.
 * @param place - Where it comes among the album's tracks, where nothing numbers it.
 * @returns Its name.
 */
const trackNameOf = (track: Track, isOnDiscs: boolean, place: number): string => {
  const stem = basename(track.file.name, extname(track.file.name));
  const numbered = LEADING_NUMBER.exec(stem);
  const number = track.tags.track ?? (numbered?.[2] === undefined ? place : Number(numbered[2]));
  const title = safeFileName(track.tags.title ?? stem.replace(LEADING_NUMBER, '')) || 'Track';
  const disc = isOnDiscs ? `${(track.tags.disc ?? 1).toString()}-` : '';

  return `${disc}${number.toString().padStart(2, '0')} - ${title}.${extensionOf(track.file.name)}`;
};

/**
 * How surely a track is the one song asked for: by the title its tags give, then by the title its
 * file is named with, then — where its tags say it is on the album — by its disc and place there.
 * Editions and remasters noted on the end of either title, as `Song - Remastered 2011` or `Album
 * (Deluxe)`, are no difference, but a note of another version, as `(Radio Edit)`, is.
 *
 * @param track - The track.
 * @param song - The song's title, its album, and its disc and place on it.
 * @returns How surely, highest first; nought where it is not the song.
 */
const likenessToSong = (
  track: Track,
  song: { title: string; album: string | null; place: number | null; disc: number | null },
): number => {
  const stem = basename(track.file.name, extname(track.file.name)).replace(LEADING_NUMBER, '');
  const isAlike = (one: string, other: string): boolean =>
    isSameTitle(one, other) ||
    (!marksAnotherVersion(one) && isSameTitle(withoutEditions(one), withoutEditions(other)));
  const isOnAlbum =
    track.tags.album !== null && song.album !== null && isAlike(track.tags.album, song.album);

  if (track.tags.title !== null && isAlike(track.tags.title, song.title)) {
    return isOnAlbum ? 4 : 3;
  }

  if (isAlike(stem, song.title)) {
    return 2;
  }

  return isOnAlbum &&
    song.place !== null &&
    track.tags.track === song.place &&
    (song.disc === null || (track.tags.disc ?? 1) === song.disc)
    ? 1
    : 0;
};

/**
 * Whether a download's one track may be taken for the song though nothing names it so: only where
 * its tags give it no title, and its file's name marks no other version, such as a radio edit.
 *
 * @param track - The track.
 * @returns Whether nothing says it is another song or another recording.
 */
const isUnnamed = (track: Track): boolean =>
  track.tags.title === null &&
  !marksAnotherVersion(basename(track.file.name, extname(track.file.name)));

/**
 * Files the one song a download was fetched for, whether it holds that song alone or the whole of
 * its album: the track that is the song, by its tags, its name or its place, and no other, into its
 * album's folder under its artist, named as the album's own tracks are — so it sits with the rest of
 * the album if more of it comes later. A cover goes with it where the folder has none yet. Nothing
 * else in the folder is touched, and the song is kept as its own file, so removing it removes it
 * alone. Where the download holds one track and nothing names it otherwise, that track is the song.
 * However its tags name its album, as a compilation's do, it is filed and tagged as on the album it
 * was asked from, at its disc and place there, and with the song's title as MusicBrainz gives it.
 *
 * @param request - The song asked for, who by, and the album it is on.
 * @param item - The song.
 * @param files - The download's files.
 * @param tracks - Its tracks, with their tags.
 * @param isKeepingSource - Whether the download must keep its files.
 * @param tagTrack - How a filed track is tagged as what was asked for.
 * @returns The file the song was filed as, or nothing where the download does not hold it.
 */
const fileSong = async (
  request: Pick<MediaRequestRecord, 'libraryPath' | 'title' | 'artistName'> &
    Partial<Pick<MediaRequestRecord, 'song'>>,
  item: Fileable,
  files: readonly DownloadedFile[],
  tracks: readonly Track[],
  isKeepingSource: boolean,
  tagTrack: TagTrack,
): Promise<string | null> => {
  const song = {
    title: item.title,
    album: request.song?.album ?? null,
    place: request.song?.place ?? null,
    disc: request.song?.disc ?? null,
  };
  const [best] = tracks
    .map((track) => ({ track, likeness: likenessToSong(track, song) }))
    .filter((one) => one.likeness > 0 || (tracks.length === 1 && isUnnamed(one.track)))
    .toSorted((left, right) => right.likeness - left.likeness);

  if (best === undefined) {
    return null;
  }

  const { track } = best;
  const artist = request.artistName ?? track.tags.artist ?? request.title;
  const folder = albumFolderOf(request.libraryPath, {
    artist,
    title: song.album ?? track.tags.album ?? item.title,
    year: (item.airDate === null ? null : Number(item.airDate.slice(0, 4))) ?? track.tags.year,
  });
  const destination = join(
    folder,
    trackNameOf(
      {
        ...track,
        tags: {
          ...track.tags,
          track: song.place ?? track.tags.track,
          disc: request.song === undefined || request.song === null ? track.tags.disc : song.disc,
        },
      },
      request.song === undefined || request.song === null
        ? (track.tags.disc ?? 1) > 1
        : song.disc !== null,
      song.place ?? 1,
    ),
  );

  await placeFile(track.file.path, destination, isKeepingSource);

  if (request.song !== undefined && request.song !== null) {
    await tagTrack(
      destination,
      {
        title: item.title,
        album: request.song.album,
        albumArtist: artist,
        date: item.airDate,
        releaseGroupId: request.song.albumMusicBrainzId,
        recordingId: request.song.recordingId,
        trackNumber: request.song.place,
        discNumber: request.song.disc,
      },
      isKeepingSource,
    );
  }

  const cover = files.find(
    (file) =>
      COVER.test(file.name) && `${dirname(track.file.path)}/`.startsWith(`${dirname(file.path)}/`),
  );
  const hasCover = await Promise.all(
    ['jpg', 'jpeg', 'png'].map((extension) =>
      access(join(folder, `cover.${extension}`)).then(
        () => true,
        () => false,
      ),
    ),
  );

  if (cover !== undefined && !hasCover.includes(true)) {
    await placeFile(cover.path, join(folder, `cover.${extensionOf(cover.name)}`), isKeepingSource);
  }

  return destination;
};

/**
 * Files the albums a finished download holds into a music library as the albums they were asked
 * for, not by what the download's folder is called: each album into its artist's folder, named for
 * the album asked for and the year it first came out, and each track by its disc, place and title,
 * tagged as on that album, so a remaster or another edition joins the album it was fetched as. The
 * artist comes from the tracks' tags, and an album sent by hand, which nothing says is any album in
 * particular, is named and left as its tags say. A cover picture goes with them, from beside
 * the tracks or from the album's own folder above its discs. Where an album was here before, as an
 * upgrade replaces it, the tracks this did not bring are removed.
 *
 * A collaboration of the artist asked for is filed under that artist, its tracks keeping the
 * credit that names the others. A lossless copy of an album the library held lossy is filed beside
 * it, in a folder of its own, since the library's own files are never touched. A song asked for on
 * its own is filed alone, as `fileSong` says.
 *
 * @param request - The artist or album asked for.
 * @param items - The albums the download was fetched for.
 * @param contentPath - Where the download is, as this service sees it.
 * @param isKeepingSource - Whether the download must keep its files, as a seeding torrent must.
 * @param readTags - How a track's tags are read.
 * @param tagTrack - How a filed track is tagged as what was asked for.
 * @returns The folder each album was filed into, how many tracks went into each, and which could
 *   not be found in it.
 */
const fileAlbum = async (
  request: Pick<MediaRequestRecord, 'kind' | 'libraryPath' | 'title' | 'artistName'> &
    Partial<Pick<MediaRequestRecord, 'song'>>,
  items: readonly Fileable[],
  contentPath: string,
  isKeepingSource: boolean,
  readTags: (path: string) => Promise<AudioTags> = readAudioTags,
  tagTrack: TagTrack = tagAsAsked,
): Promise<Filed> => {
  const files = await findDownloadedFiles(contentPath);
  const tracks = await Promise.all(
    files
      .filter((file) => AUDIO_FILE_EXTENSIONS.has(extensionOf(file.name)))
      .map(async (file) => ({ file, tags: await readTags(file.path) })),
  );
  const filed = new Map<string, string>();
  const trackCounts = new Map<string, number>();
  const missing: string[] = [];
  const asked = request.artistName ?? request.title;

  if (request.kind === 'song') {
    for (const item of items) {
      const path = await fileSong(request, item, files, tracks, isKeepingSource, tagTrack);

      if (path === null) {
        missing.push(item.id);
      } else {
        filed.set(item.id, path);
        trackCounts.set(item.id, 1);
      }
    }

    return { filed, missing, trackCounts };
  }

  for (const item of items) {
    const own = tracksOf(item, tracks, items.length === 1).toSorted(
      (left, right) =>
        (left.tags.disc ?? 1) - (right.tags.disc ?? 1) ||
        (left.tags.track ?? 0) - (right.tags.track ?? 0) ||
        left.file.path.localeCompare(right.file.path),
    );

    if (own.length === 0) {
      missing.push(item.id);
      continue;
    }

    const credited = commonest(own.map((track) => track.tags.artist));
    const artist =
      credited === null ||
      (request.kind === 'artist' && partsOfCollaboration(credited, asked) !== null)
        ? asked
        : credited;
    const releaseGroupId = item.musicBrainzId ?? null;
    const firstOut = item.airDate === null ? null : Number(item.airDate.slice(0, 4));
    const tagged = {
      title: commonest(own.map((track) => track.tags.album)),
      year: commonest(own.map((track) => track.tags.year)),
    };
    const named = albumFolderOf(request.libraryPath, {
      artist,
      title: releaseGroupId === null ? (tagged.title ?? item.title) : item.title,
      year: releaseGroupId === null ? (tagged.year ?? firstOut) : (firstOut ?? tagged.year),
    });
    const folder =
      item.filePath === null && (item.heldQuality ?? null) !== null ? `${named} [Lossless]` : named;
    const isOnDiscs = own.some((track) => (track.tags.disc ?? 1) > 1);
    const placed = new Set<string>();

    for (const [place, track] of own.entries()) {
      const destination = join(folder, trackNameOf(track, isOnDiscs, place + 1));

      await placeFile(track.file.path, destination, isKeepingSource);
      if (releaseGroupId !== null) {
        await tagTrack(
          destination,
          {
            title: null,
            album: item.title,
            albumArtist: artist,
            date: item.airDate,
            releaseGroupId,
            recordingId: null,
            trackNumber: null,
            discNumber: null,
          },
          isKeepingSource,
        );
      }
      placed.add(destination);
    }

    const cover = files.find(
      (file) =>
        COVER.test(file.name) &&
        own.some((track) => `${dirname(track.file.path)}/`.startsWith(`${dirname(file.path)}/`)),
    );

    if (cover !== undefined) {
      await placeFile(
        cover.path,
        join(folder, `cover.${extensionOf(cover.name)}`),
        isKeepingSource,
      );
    }

    if (item.filePath !== null) {
      const before = await readdir(item.filePath).catch(() => []);

      for (const name of before) {
        const path = join(item.filePath, name);

        if (AUDIO_FILE_EXTENSIONS.has(extensionOf(name)) && !placed.has(path)) {
          await unlink(path).catch(() => undefined);
        }
      }
    }

    filed.set(item.id, folder);
    trackCounts.set(item.id, own.length);
  }

  return { filed, missing, trackCounts };
};

export { fileAlbum };
