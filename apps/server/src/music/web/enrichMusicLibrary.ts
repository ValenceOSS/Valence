import { nameKey } from "@ValenceServer/music/nameKey";
import { findAlbumCover } from "@ValenceServer/music/web/findAlbumCover";
import { findAppleAlbumCoverUrl } from "@ValenceServer/music/web/findAppleAlbumCoverUrl";
import { findAppleArtistPictureUrl } from "@ValenceServer/music/web/findAppleArtistPictureUrl";
import { findDeezerArtistPictureUrl } from "@ValenceServer/music/web/findDeezerArtistPictureUrl";
import { findFanartArtistBannerUrl } from "@ValenceServer/music/web/findFanartArtistBannerUrl";
import { findArtistLooks } from "@ValenceServer/music/web/findArtistLooks";
import { findLyrics } from "@ValenceServer/music/web/findLyrics";
import type { MusicArtwork } from "@ValenceServer/music/scanMusicLibrary";
import type { MusicWeb } from "@ValenceServer/music/web/createMusicWeb";
import type { EnrichingStore } from "@ValenceServer/music/web/EnrichingStore";

type EnrichOptions = {
  libraryId: string;
  store: EnrichingStore;
  web: MusicWeb;
  artwork: MusicArtwork;
  audioDbKey: string;
  fanartKey?: string;
  looksUpArtwork?: boolean;
  isAgain?: boolean;
  onProgress?: (done: number, total: number) => void;
  isCancelled?: () => boolean;
};

type Enriched = {
  covers: number;
  pictures: number;
  videos: number;
  lyrics: number;
};

/**
 * Reduces a song's title to what it is matched on against a video's: the name without whatever is
 * in brackets after it, so "Caramel (Official Video)" is Caramel.
 *
 * @param title - The title.
 * @returns What it is matched on.
 */
const matchable = (title: string): string =>
  nameKey(
    title
      .slice(0, 300)
      .replace(/\s+/g, " ")
      .replace(/ ?[([].*?[)\]] ?/g, " "),
  );

/**
 * Fills in what a music library's own files did not say, from the services music is described by:
 * covers for albums that came without one, photographs of the artists, their music videos, and
 * the words of songs that came without them. Apple's catalogue is asked first for a cover or a
 * photograph, then Deezer, and only then MusicBrainz's Cover Art Archive or TheAudioDB; Apple and
 * Deezer need no key.
 *
 * A picture kept earlier whose file has since gone is forgotten first, so it is looked for again
 * rather than drawn as a picture that is not there.
 *
 * A library told to keep only its files' own artwork has no covers or photographs looked up for
 * it, but still has its videos and words looked for.
 *
 * Only what is missing is asked for, and each album, artist and song is asked about once — what
 * was looked up and not found is remembered as looked up, so a rescan does not ask the same
 * questions of the same sites again — unless it is asked to look again, as a forced scan does, for
 * whatever is still missing. What could not be asked, because a site was down, slow or failing, is
 * not remembered as looked up, so one scan during an outage does not leave a library without covers
 * or words until a forced scan. Anything the files do carry is never replaced.
 *
 * @param options - The library, where things are kept, the way out to the web, where pictures are
 *   drawn to, the TheAudioDB key and the fanart.tv key a banner falls back to, whether to look for covers and photographs, whether to ask again about what was not found before, and how to
 *   report progress and hear of cancellation.
 * @returns How much was found.
 */
const enrichMusicLibrary = async ({
  libraryId,
  store,
  web,
  artwork,
  audioDbKey,
  fanartKey = "",
  looksUpArtwork = true,
  isAgain = false,
  onProgress,
  isCancelled = () => false,
}: EnrichOptions): Promise<Enriched> => {
  const found: Enriched = { covers: 0, pictures: 0, videos: 0, lyrics: 0 };

  /**
   * Reads a picture a catalogue pointed at, where it pointed at one.
   *
   * @param finding - Where the picture is, once found.
   * @returns The picture, or nothing.
   */
  const fromTheWeb = async (finding: Promise<string | null>): Promise<Uint8Array | null> => {
    const address = await finding;

    return address === null ? null : web.bytes(address);
  };
  const aPictureFrom = async (
    finding: Promise<string | null>,
  ): Promise<{ bytes: Uint8Array; address: string } | null> => {
    const address = await finding;
    const bytes = address === null ? null : await web.bytes(address);

    return address === null || bytes === null ? null : { bytes, address };
  };
  for (const kept of await store.picturesKept(libraryId)) {
    if (!(await artwork.isKept(kept.path))) {
      await store.forgetPicture(kept.kind, kept.id);
    }
  }

  const albums = looksUpArtwork ? await store.albumsToLookUp(libraryId, isAgain) : [];
  const artists = await store.artistsToLookUp(libraryId, isAgain);
  const songs = await store.songsWithoutLyrics(libraryId, isAgain);
  const total = albums.length + artists.length + songs.length;
  let done = 0;

  const step = () => {
    done += 1;
    onProgress?.(done, total);
  };

  const failures = () => web.failures?.() ?? 0;

  for (const album of albums) {
    if (isCancelled()) {
      return found;
    }

    const failedBefore = failures();
    const cover =
      (await fromTheWeb(findAppleAlbumCoverUrl(web, album))) ?? (await findAlbumCover(web, album));
    const kept = cover === null ? null : await artwork.keep("album", album.id, { bytes: cover });

    if (kept !== null) {
      await store.setAlbumArtwork(album.id, kept);
      found.covers += 1;
    }

    if (kept !== null || failures() === failedBefore) {
      await store.markAlbumLookedUp(album.id);
    }

    step();
  }

  for (const artist of artists) {
    if (isCancelled()) {
      return found;
    }

    const failedBefore = failures();
    const looks = await findArtistLooks(web, audioDbKey, artist.name);
    const fromLooks =
      looks.picture === null || looks.pictureUrl === null
        ? null
        : { bytes: looks.picture, address: looks.pictureUrl };
    const picture =
      artist.hasImage || !looksUpArtwork
        ? null
        : ((await aPictureFrom(findAppleArtistPictureUrl(web, artist.name))) ??
          (await aPictureFrom(findDeezerArtistPictureUrl(web, artist.name))) ??
          fromLooks);

    if (picture !== null) {
      const kept = await artwork.keep("artist", artist.id, { bytes: picture.bytes });

      if (kept !== null) {
        await store.setArtistImage(artist.id, kept, picture.address);
        found.pictures += 1;
      }
    }

    if (artist.hasImage && !artist.hasPictureUrl && looksUpArtwork) {
      const address =
        (await findAppleArtistPictureUrl(web, artist.name)) ??
        (await findDeezerArtistPictureUrl(web, artist.name)) ??
        looks.pictureUrl;

      if (address !== null) {
        await store.setArtistPictureUrl(artist.id, address);
      }
    }

    const banner =
      artist.hasBanner || !looksUpArtwork
        ? null
        : (looks.banner ??
          (await fromTheWeb(findFanartArtistBannerUrl(web, fanartKey, looks.musicbrainzId))));

    if (banner !== null) {
      const kept = await artwork.keep("banner", artist.id, { bytes: banner });

      if (kept !== null) {
        await store.setArtistBanner(artist.id, kept);
      }
    }

    if (looks.videos.length > 0) {
      const byTitle = new Map(
        looks.videos.map((video) => [matchable(video.title), video.youtubeId]),
      );

      for (const song of await store.songsBy(artist.id)) {
        const youtubeId = byTitle.get(matchable(song.title));

        if (youtubeId !== undefined) {
          await store.setVideo(song.id, youtubeId);
          found.videos += 1;
        }
      }
    }

    if (failures() === failedBefore) {
      await store.markArtistLookedUp(artist.id);
    }

    step();
  }

  for (const song of songs) {
    if (isCancelled()) {
      return found;
    }

    const failedBefore = failures();
    const words = await findLyrics(web, song);

    if (words !== null || failures() === failedBefore) {
      await store.keepFoundLyrics(song.id, words);
    }

    if (words !== null) {
      found.lyrics += 1;
    }

    step();
  }

  return found;
};

export type { Enriched };

export { enrichMusicLibrary };
