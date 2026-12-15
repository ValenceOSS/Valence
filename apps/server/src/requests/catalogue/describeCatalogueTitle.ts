import { releaseGroupCoverUrl } from '@ValenceServer/requests/musicBrainz/releaseGroupCoverUrl';
import { namedPreviewUrl } from '@ValenceServer/music/web/namedPreviewUrl';
import { APPLE_ID_PREFIX } from '@ValenceServer/requests/apple/APPLE_ID_PREFIX';
import { DEEZER_ID_PREFIX } from '@ValenceServer/requests/catalogue/DEEZER_ID_PREFIX';
import type { AlbumFacts, CatalogueTitleDetail } from '@ValenceContracts/schemas/CatalogueTitle';
import type {
  ReleaseType,
  MediaRequestKind,
  MusicCatalogueKind,
  RequestCatalogue,
} from '@ValenceContracts/schemas/MediaRequest';
import type { OpenLibraryDescription } from '@ValenceServer/requests/openLibrary/describeOpenLibraryBook';
import type { AppleAlbumDetail } from '@ValenceServer/music/web/AppleAlbumDetailSchema';
import type { DeezerAlbumDetail } from '@ValenceServer/music/web/deezer/describeDeezerAlbum';
import type { CatalogueDescription } from '@ValenceServer/library/MetadataProvider';
import type { AudiobookFound } from '@ValenceServer/books/matching/AudiobookFound';
import { asinOfBookId } from '@ValenceContracts/functions/asinOfBookId';
import { audibleBookIdOf } from '@ValenceContracts/functions/audibleBookIdOf';

type UnstoodDetail = Omit<CatalogueTitleDetail, 'standing' | 'episodesOnTheWay'>;

type DescriptionSources = {
  describeTitle: (tmdbId: string, kind: 'tv' | 'movie') => Promise<CatalogueDescription | null>;
  describeMusic: (
    musicBrainzId: string,
    kind: MusicCatalogueKind,
  ) => Promise<RequestCatalogue | null>;
  findOnMusicBrainz: (kind: MusicCatalogueKind, deezerId: number) => Promise<string | null>;
  findAppleOnMusicBrainz: (kind: MusicCatalogueKind, appleId: string) => Promise<string | null>;
  describeBook: (openLibraryId: number) => Promise<OpenLibraryDescription | null>;
  describeAppleAlbum: (album: {
    title: string;
    artistName: string;
    releaseGroupId: string;
    type: ReleaseType | null;
  }) => Promise<AppleAlbumDetail | null | undefined>;
  describeDeezerAlbum: (album: {
    title: string;
    artistName: string;
    releaseGroupId: string;
  }) => Promise<DeezerAlbumDetail | null | undefined>;
  readLogo?: (tmdbId: string, kind: 'tv' | 'movie') => Promise<string | null>;
  readAlbumFacts?: (musicBrainzId: string) => Promise<AlbumFacts | null>;
  findBookSeries?: (
    title: string,
    author: string | null,
  ) => Promise<{ asin: string; name: string; position: string | null } | null>;
  resolveBook?: (id: string) => Promise<number | null>;
  describeAudiobook?: (asin: string) => Promise<AudiobookFound | null>;
};

/**
 * The MusicBrainz id a music title goes by: its own, or — for one known only from Deezer's or
 * Apple's charts — the one MusicBrainz is sure it is.
 *
 * @param sources - Where to look.
 * @param kind - Whether it is an artist or an album.
 * @param id - The id it was listed under.
 * @returns The MusicBrainz id, or null where it could not be found.
 */
const musicBrainzIdOf = async (
  sources: DescriptionSources,
  kind: MusicCatalogueKind,
  id: string,
): Promise<string | null> => {
  if (id.startsWith(APPLE_ID_PREFIX)) {
    return sources.findAppleOnMusicBrainz(kind, id.slice(APPLE_ID_PREFIX.length));
  }

  if (!id.startsWith(DEEZER_ID_PREFIX)) {
    return id;
  }

  const deezerId = Number(id.slice(DEEZER_ID_PREFIX.length));

  return Number.isInteger(deezerId) && deezerId > 0
    ? sources.findOnMusicBrainz(kind, deezerId)
    : null;
};

/**
 * Everything a title's page shows of something not asked for yet: a film or series with its
 * backdrop, genres, running time, cast and trailer from the catalogue, a book with its authors and
 * subjects from Open Library — one listed from Audible as Audible sells it, with who reads it, since
 * it is asked for by its Audible id, and one named by Hardcover first found on Open Library, as the
 * work a request for it is made by — or an artist with their albums and an album with its artist from
 * MusicBrainz. A title from Deezer's charts is found in MusicBrainz
 * first, so it can be asked for by the id a request needs. An album's songs, with their previews,
 * genres and label come from Deezer, or its songs from MusicBrainz with previews found by name
 * where Deezer does not have it, and its notes from Apple Music. One whose Deezer or Apple details are still being read
 * is answered without them, and says so, so its page need not wait on either.
 *
 * @param sources - Where each kind is described.
 * @param kind - What kind of title it is.
 * @param id - The id it was listed under.
 * @param region - Whose age certificate a film or series carries.
 * @returns What its page shows, or null where it could not be found.
 */
const describeCatalogueTitle = async (
  sources: DescriptionSources,
  kind: MediaRequestKind,
  id: string,
  region = 'GB',
): Promise<UnstoodDetail | null> => {
  if (kind === 'film' || kind === 'series') {
    const found = await sources.describeTitle(id, kind === 'film' ? 'movie' : 'tv');
    const logoUrl =
      found === null
        ? null
        : ((await sources.readLogo?.(id, kind === 'film' ? 'movie' : 'tv').catch(() => null)) ??
          null);

    return found === null
      ? null
      : {
          kind,
          id,
          musicBrainzId: null,
          title: found.title,
          subtitle: null,
          year: found.year,
          overview: found.overview,
          posterUrl: found.posterUrl,
          backdropUrl: found.backdropUrl,
          logoUrl,
          genres: found.genres,
          runtimeMinutes: found.runtimeMinutes,
          cast: found.cast,
          albums: [],
          authors: [],
          tracks: [],
          albumFacts: null,
          label: null,
          trailerKey: found.trailerKey,
          isStillReading: false,
          rating: found.rating ?? null,
          certification: found.certifications?.[region] ?? null,
          certificationRegion: region,
        };
  }

  const asin = kind === 'book' ? asinOfBookId(id) : null;
  const audiobook =
    asin === null ? null : ((await sources.describeAudiobook?.(asin).catch(() => null)) ?? null);

  if (audiobook !== null) {
    return {
      kind: 'book',
      id: audibleBookIdOf(audiobook.asin ?? asin ?? ''),
      musicBrainzId: null,
      title: audiobook.title,
      subtitle: audiobook.authors[0] ?? null,
      year: audiobook.year,
      overview: audiobook.overview,
      posterUrl: audiobook.coverUrl,
      backdropUrl: null,
      logoUrl: null,
      genres: audiobook.genres,
      runtimeMinutes:
        audiobook.runtimeSeconds === null || audiobook.runtimeSeconds <= 0
          ? null
          : Math.max(1, Math.round(audiobook.runtimeSeconds / 60)),
      cast: [],
      albums: [],
      authors: audiobook.authors,
      narrators: audiobook.narrators,
      series:
        (await sources.findBookSeries?.(audiobook.title, audiobook.authors[0] ?? null)) ?? null,
      tracks: [],
      albumFacts: null,
      label: null,
      trailerKey: null,
      isStillReading: false,
    };
  }

  if (kind === 'book') {
    const openLibraryId = /^\d+$/u.test(id)
      ? Number(id)
      : ((await sources.resolveBook?.(id)) ?? Number.NaN);
    const found =
      Number.isInteger(openLibraryId) && openLibraryId > 0
        ? await sources.describeBook(openLibraryId)
        : null;

    return found === null
      ? null
      : {
          kind,
          id: openLibraryId.toString(),
          musicBrainzId: null,
          title: found.title,
          subtitle: found.authors[0] ?? null,
          year: found.year,
          overview: found.overview,
          posterUrl: found.posterUrl,
          backdropUrl: null,
          logoUrl: null,
          genres: found.subjects,
          runtimeMinutes: null,
          cast: [],
          albums: [],
          authors: found.authors,
          series: (await sources.findBookSeries?.(found.title, found.authors[0] ?? null)) ?? null,
          tracks: [],
          albumFacts: null,
          label: null,
          trailerKey: null,
          isStillReading: false,
        };
  }

  if (kind === 'bookSeries' || kind === 'song') {
    return null;
  }

  const musicBrainzId = await musicBrainzIdOf(sources, kind, id);
  const [found, facts] =
    musicBrainzId === null
      ? [null, null]
      : await Promise.all([
          sources.describeMusic(musicBrainzId, kind),
          kind === 'album'
            ? (sources.readAlbumFacts?.(musicBrainzId).catch(() => null) ?? null)
            : null,
        ]);
  const [apple, deezer] =
    kind !== 'album' || musicBrainzId === null || found === null || found.artist === null
      ? [null, null]
      : await Promise.all([
          sources.describeAppleAlbum({
            title: found.title,
            artistName: found.artist,
            releaseGroupId: musicBrainzId,
            type: found.albums[0]?.type ?? null,
          }),
          sources.describeDeezerAlbum({
            title: found.title,
            artistName: found.artist,
            releaseGroupId: musicBrainzId,
          }),
        ]);

  return musicBrainzId === null || found === null
    ? null
    : {
        kind,
        id: musicBrainzId,
        musicBrainzId,
        title: found.title,
        subtitle: kind === 'album' ? found.artist : null,
        year: found.year,
        overview: apple?.notes ?? found.overview,
        posterUrl: found.posterUrl,
        backdropUrl: null,
        logoUrl: null,
        genres:
          deezer !== null && deezer !== undefined && deezer.genres.length > 0
            ? deezer.genres
            : (facts?.genres ?? []),
        runtimeMinutes: null,
        cast: [],
        albums:
          kind === 'artist'
            ? found.albums.map((album) => ({
                ...album,
                coverUrl: releaseGroupCoverUrl(album.id, {
                  title: album.title,
                  artist: found.title,
                  type: album.type,
                }),
              }))
            : [],
        authors: [],
        tracks:
          deezer !== null && deezer !== undefined && deezer.tracks.length > 0
            ? deezer.tracks
            : kind === 'album'
              ? (found.albums[0]?.tracks ?? []).map((track, at) => ({
                  disc: 1,
                  number: at + 1,
                  title: track.title,
                  seconds: track.seconds,
                  previewUrl:
                    found.artist === null
                      ? null
                      : namedPreviewUrl({
                          title: track.title,
                          artist: found.artist,
                          album: found.title,
                        }),
                }))
              : [],
        label: facts?.label ?? deezer?.label ?? null,
        albumFacts: facts,
        trailerKey: null,
        isStillReading: apple === undefined || deezer === undefined,
      };
};

export type { DescriptionSources, UnstoodDetail };

export { describeCatalogueTitle };
