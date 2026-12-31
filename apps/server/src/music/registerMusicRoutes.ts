import { mixKindsAsked } from "@ValenceServer/music/mixes/mixKindsAsked";
import { mixAsShown } from "@ValenceServer/music/mixes/mixAsShown";
import { mixSummaryOf } from "@ValenceServer/music/mixes/mixSummaryOf";
import type { MusicPlayedFromKind } from "@ValenceContracts/schemas/MusicPlayedFrom";
import type { MusicRecentlyPlayedItem } from "@ValenceContracts/schemas/MusicRecentlyPlayed";
import { ReleaseTypeSchema } from "@ValenceContracts/schemas/MediaRequest";
import { prefersOnlyWhetherReady } from "@ValenceServer/music/prefersOnlyWhetherReady";
import { isDeezerPreview } from "@ValenceServer/music/web/deezer/isDeezerPreview";
import { createPublicOnlyFetch } from "@ValenceServer/live/createPublicOnlyFetch";
import { prefersAnAnswerNow } from "@ValenceServer/music/prefersAnAnswerNow";
import { registerPlaylistImportRoutes } from "@ValenceServer/music/registerPlaylistImportRoutes";
import { registerPlaylistFolderRoutes } from "@ValenceServer/music/registerPlaylistFolderRoutes";
import { frameFromQuery } from "@ValenceServer/pictures/frameFromQuery";
import { tooBigToRead } from "@ValenceServer/api/tooBigToRead";
import { bodyOf } from "@ValenceI18n/bodyOf";
import { describePictureFault } from "@ValenceServer/profiles/describePictureFault";
import { ARTWORK_LIMITS } from "@ValenceServer/playlists/ARTWORK_LIMITS";
import type { OpenAPIHono } from "@hono/zod-openapi";
import {
  addPlaylistEntriesRoute,
  linkPlaylistEntryRoute,
  unlinkPlaylistEntryRoute,
  changeMusicPreferencesRoute,
  readMusicPreferencesRoute,
  castTrackRoute,
  commandDeviceRoute,
  createPlaylistRoute,
  dropPlaylistEntryRoute,
  followArtistRoute,
  listAlbumsRoute,
  listArtistsRoute,
  listDevicesRoute,
  listLikedRoute,
  listSongsRoute,
  readDiscographyRoute,
  listGenresRoute,
  listEditorsShelvesRoute,
  listMixesRoute,
  listRecentlyPlayedRoute,
  listPicksRoute,
  listPlaylistsRoute,
  listTracksRoute,
  movePlaylistEntryRoute,
  readAlbumArtworkRoute,
  readAlbumRoute,
  readArtistImageRoute,
  readArtistBannerRoute,
  readArtistRoute,
  readLyricsRoute,
  readMixRoute,
  readPlaylistRoute,
  removePlaylistRoute,
  reportNowPlayingRoute,
  searchMusicRoute,
  streamCastTrackRoute,
  streamTrackRoute,
  unfollowArtistRoute,
  updatePlaylistRoute,
} from "@ValenceServer/routes/MusicRoute";
import { renditionFor } from "@ValenceServer/music/renditionFor";
import { deviceOwnerOf } from "@ValenceServer/devices/deviceOwnerOf";
import type { Viewer } from "@ValenceServer/visibility/Viewer";
import type { RefusalBody } from "@ValenceI18n/RefusalBody";
import { namedPreviewUrl } from "@ValenceServer/music/web/namedPreviewUrl";
import type { Permission } from "@ValenceContracts/schemas/Permission";
import type { MusicServices } from "@ValenceServer/music/MusicServices";
import { refuse } from "@ValenceI18n/refuse";
import { narrowAsAsked } from "@ValenceServer/images/narrowAsAsked";
import { createRateLimiter } from "@ValenceServer/linking/createRateLimiter";
import { createExpiringCache } from "@ValenceServer/library/createExpiringCache";
import { readAheadAtOnce } from "@ValenceServer/music/web/readAheadAtOnce";
import { isCatalogueId } from "@ValenceServer/music/isCatalogueId";
import { isShortLookup } from "@ValenceServer/music/isShortLookup";
import { createDirectTickets } from "@ValenceServer/linking/content/createDirectTickets";
import type { AudioQuality } from "@ValenceContracts/schemas/Music";
import type { MediaRequest } from "@ValenceContracts/schemas/MediaRequest";
import { markRequestedSongs } from "@ValenceServer/playlists/markRequestedSongs";
import { requestedSongsOf } from "@ValenceServer/playlists/requestedSongsOf";

type MusicRouteOptions = {
  viewerOf: (headers: Headers) => Promise<Viewer | null>;
  music: MusicServices;
  requires: (headers: Headers, permission: Permission) => Promise<boolean>;
  peerOf?: (headers: Headers) => string | undefined;
  reachPreview?: typeof fetch;
  everyRequest?: () => Promise<readonly MediaRequest[]>;
  refusalToPlay?: (viewer: Viewer, trackId: string) => Promise<RefusalBody | null>;
};

const PREVIEW_HEADERS_PASSED_ON = ["content-length", "content-range", "accept-ranges"] as const;

const PREVIEW_KEPT_FOR = "private, max-age=86400";

const ONLY_WHETHER_READY = { "cache-control": "no-store", vary: "prefer" };

const STILL_LOOKING = { "retry-after": "2", "cache-control": "no-store", vary: "prefer" };

const NOBODY = refuse("error.common.nobodyIsSignedIn");

const NO_PROFILE = refuse("error.music.chooseAProfileFirst");

const FILLS_ITSELF = refuse("error.music.aSmartPlaylistFillsItself");

const PICKS_LIMIT = 30;

const LOOKUPS_AT_MOST = 240;

const LOOKUPS_WITHIN_MS = 60_000;

const LOOKED_UP_REMEMBERED_FOR = 10;

const COVERS_READ_AT_ONCE = 10;

const COVERS_READ_AHEAD = 100;

const COVERS_READ_AHEAD_AGAIN_AFTER_MS = 10 * 60 * 1000;

const LOOKED_UP_HELD = 50_000;

const RECENTLY_PLAYED_READ = 60;

const RECENTLY_PLAYED_SHOWN = 30;
/**
 * The profile a viewer is acting as, where they are signed in and acting as one.
 *
 * @param viewer - Who is asking.
 * @returns Their profile, or nothing.
 */
const profileOf = (viewer: Viewer | null): string | null =>
  viewer?.kind === "account" ? viewer.profileId : null;

/**
 * Answers every music and playlist address: browsing, searching, streaming, lyrics, following
 * artists, playlists, and the devices one person can hand playback between.
 *
 * Kept apart from the rest of the application's routes because it is a whole area of its own with
 * one set of services behind it. Everything reads as the viewer asking, so what a restriction keeps
 * from somebody is left out here the same as everywhere else.
 *
 * @param app - The application to add the routes to.
 * @param options - How to tell who is asking, the services music is read through, which linked
 *   server a request came in from, where it did, for a test how an Apple Music preview is fetched,
 *   and every request, so a playlist's missing songs already asked for are marked so.
 */
const registerMusicRoutes = (
  app: OpenAPIHono,
  {
    viewerOf,
    music,
    requires,
    peerOf,
    reachPreview = createPublicOnlyFetch(fetch),
    everyRequest,
    refusalToPlay,
  }: MusicRouteOptions,
): void => {
  const mayLookUp = createRateLimiter({ most: LOOKUPS_AT_MOST, withinMs: LOOKUPS_WITHIN_MS });
  const lookedUp = createExpiringCache<true>(LOOKUPS_WITHIN_MS * LOOKED_UP_REMEMBERED_FOR, {
    holds: LOOKED_UP_HELD,
  });
  const coversReadAhead = createExpiringCache<true>(COVERS_READ_AHEAD_AGAIN_AFTER_MS, {
    holds: LOOKED_UP_HELD,
  });

  /**
   * Whether somebody may have a picture looked up: once against how many they may start a minute
   * for each picture, and freely again while they ask after one already started.
   *
   * @param caller - Who is asking.
   * @param url - The picture's address, as asked for.
   * @returns Whether it may be looked up.
   */
  const mayStartLookUp = (caller: string, url: string): boolean => {
    const { pathname, search } = new URL(url);
    const key = `${caller}\n${pathname}${search}`;

    if (lookedUp.get(key) !== undefined) {
      return true;
    }

    if (!mayLookUp(caller)) {
      return false;
    }

    lookedUp.set(key, true);

    return true;
  };
  /**
   * Passes one of Deezer's song previews on through this server, a range at a time where one is
   * asked for, labelled as the audio it is.
   *
   * @param from - A fresh link to the preview at Deezer, or nothing where there is none.
   * @param request - The request asking for it.
   * @returns The preview, or why it could not be had.
   */
  const passPreviewOn = async (from: string | null, request: Request): Promise<Response> => {
    if (from === null || !isDeezerPreview(from)) {
      return Response.json(refuse("error.music.thatPreviewCannotBePlayed"), { status: 404 });
    }

    const range = request.headers.get("range");
    const answer = await reachPreview(from, {
      headers: range === null ? {} : { range },
      signal: request.signal,
    }).catch(() => null);

    if (answer === null || answer.body === null || (!answer.ok && answer.status !== 206)) {
      return Response.json(refuse("error.music.thatPreviewCannotBePlayed"), { status: 502 });
    }

    const headers = new Headers({
      "content-type": answer.headers.get("content-type") ?? "audio/mpeg",
      "cache-control": PREVIEW_KEPT_FOR,
    });

    for (const name of PREVIEW_HEADERS_PASSED_ON) {
      const value = answer.headers.get(name);

      if (value !== null) {
        headers.set(name, value);
      }
    }

    return new Response(answer.body, { status: answer.status, headers });
  };
  /**
   * The length of a song the library does not have, where its preview has been looked for already,
   * for a list that did not say how long it is.
   *
   * @param song - The song, as its list names it.
   * @returns Its length in seconds, or nothing where it is not known yet.
   */
  const lengthKnownOf = (song: { title: string; artist: string; album: string | null }) =>
    music.previews?.lengthOf(song) ?? null;

  const callerOf = (viewer: Viewer, headers: Headers): string =>
    viewer.kind === "account"
      ? viewer.accountId
      : viewer.kind === "guest"
        ? viewer.shareId
        : `server:${peerOf?.(headers) ?? ""}`;

  app.openapi(listAlbumsRoute, async (context) => {
    const viewer = await viewerOf(context.req.raw.headers);

    if (viewer === null) {
      return context.json(NOBODY, 401);
    }

    const { order, compilations, limit, offset } = context.req.valid("query");

    return context.json(
      {
        albums: await music.library.listAlbums(viewer, {
          ...(order === undefined ? {} : { order }),
          ...(compilations === undefined ? {} : { onlyCompilations: compilations }),
          ...(limit === undefined ? {} : { limit }),
          ...(offset === undefined ? {} : { offset }),
        }),
      },
      200,
    );
  });

  app.openapi(listArtistsRoute, async (context) => {
    const viewer = await viewerOf(context.req.raw.headers);

    if (viewer === null) {
      return context.json(NOBODY, 401);
    }

    const { order, favourites, limit, offset } = context.req.valid("query");

    return context.json(
      {
        artists: await music.library.listArtists(viewer, {
          ...(order === undefined ? {} : { order }),
          ...(favourites === undefined ? {} : { onlyFavourites: favourites }),
          ...(limit === undefined ? {} : { limit }),
          ...(offset === undefined ? {} : { offset }),
        }),
      },
      200,
    );
  });

  app.openapi(readAlbumRoute, async (context) => {
    const viewer = await viewerOf(context.req.raw.headers);

    if (viewer === null) {
      return context.json(NOBODY, 401);
    }

    const found = await music.library.readAlbum(viewer, context.req.valid("param").albumId);

    return found === null
      ? context.json(refuse("error.common.noSuchAlbum"), 404)
      : context.json(found, 200);
  });

  app.openapi(readAlbumArtworkRoute, async (context) => {
    const viewer = await viewerOf(context.req.raw.headers);

    if (viewer === null) {
      return context.json(NOBODY, 401);
    }

    const path = await music.library.readAlbumArtwork(viewer, context.req.valid("param").albumId);
    const whole = path === null ? null : await music.readImage(path);

    if (whole === null) {
      return context.json(refuse("error.music.noCoverForThatAlbum"), 404);
    }

    const bytes = (await narrowAsAsked(whole, context.req.valid("query").size)) ?? whole;

    return context.body(bytes.slice().buffer, 200, {
      "content-type": "image/webp",
      "cache-control": "private, max-age=86400",
    });
  });

  app.openapi(readArtistRoute, async (context) => {
    const viewer = await viewerOf(context.req.raw.headers);

    if (viewer === null) {
      return context.json(NOBODY, 401);
    }

    const found = await music.library.readArtist(viewer, context.req.valid("param").artistId);

    return found === null
      ? context.json(refuse("error.music.noSuchArtist"), 404)
      : context.json(found, 200);
  });

  app.openapi(readArtistImageRoute, async (context) => {
    const viewer = await viewerOf(context.req.raw.headers);

    if (viewer === null) {
      return context.json(NOBODY, 401);
    }

    const path = await music.library.readArtistImage(viewer, context.req.valid("param").artistId);
    const bytes = path === null ? null : await music.readImage(path);

    if (bytes === null) {
      return context.json(refuse("error.music.noPictureOfThatArtist"), 404);
    }

    return context.body(bytes.slice().buffer, 200, {
      "content-type": "image/webp",
      "cache-control": "private, max-age=86400",
    });
  });

  app.openapi(readArtistBannerRoute, async (context) => {
    const viewer = await viewerOf(context.req.raw.headers);

    if (viewer === null) {
      return context.json(NOBODY, 401);
    }

    const path = await music.library.readArtistBanner(viewer, context.req.valid("param").artistId);
    const bytes = path === null ? null : await music.readImage(path);

    if (bytes === null) {
      return context.json(refuse("error.music.noPictureOfThatArtist"), 404);
    }

    return context.body(bytes.slice().buffer, 200, {
      "content-type": "image/webp",
      "cache-control": "private, max-age=86400",
    });
  });

  app.openapi(followArtistRoute, async (context) => {
    const profileId = profileOf(await viewerOf(context.req.raw.headers));

    if (profileId === null) {
      return context.json(NO_PROFILE, 401);
    }

    const kept = await music.library.keepArtist(profileId, context.req.valid("param").artistId);

    return kept
      ? context.json({ isFavourite: true }, 200)
      : context.json(refuse("error.music.noSuchArtist"), 404);
  });

  app.openapi(unfollowArtistRoute, async (context) => {
    const profileId = profileOf(await viewerOf(context.req.raw.headers));

    if (profileId === null) {
      return context.json(NO_PROFILE, 401);
    }

    await music.library.dropArtist(profileId, context.req.valid("param").artistId);

    return context.json({ isFavourite: false }, 200);
  });

  app.openapi(listTracksRoute, async (context) => {
    const viewer = await viewerOf(context.req.raw.headers);

    if (viewer === null) {
      return context.json(NOBODY, 401);
    }

    return context.json(
      { tracks: await music.library.listTracks(viewer, context.req.valid("query").ids) },
      200,
    );
  });

  app.openapi(readMusicPreferencesRoute, async (context) => {
    const profileId = profileOf(await viewerOf(context.req.raw.headers));

    if (profileId === null) {
      return context.json(NO_PROFILE, 401);
    }

    return music.preferences === undefined
      ? context.json(refuse("error.music.noMusicPreferencesHere"), 404)
      : context.json(await music.preferences.read(profileId), 200);
  });

  app.openapi(changeMusicPreferencesRoute, async (context) => {
    const profileId = profileOf(await viewerOf(context.req.raw.headers));

    if (profileId === null) {
      return context.json(NO_PROFILE, 401);
    }

    if (music.preferences === undefined) {
      return context.json(refuse("error.music.noMusicPreferencesHere"), 404);
    }

    const change = context.req.valid("json");
    const changed = await music.preferences.change(profileId, change);

    if (change.blockedArtists !== undefined || change.blockedGenres !== undefined) {
      music.mixes?.forget(profileId);
    }

    return context.json(changed, 200);
  });

  app.openapi(readDiscographyRoute, async (context) => {
    const viewer = await viewerOf(context.req.raw.headers);

    if (viewer === null) {
      return context.json(NOBODY, 401);
    }

    const found = (await music.discography?.(viewer, context.req.valid("param").artistId)) ?? null;

    return found === null
      ? context.json(refuse("error.music.noDiscographyForThatArtist"), 404)
      : context.json(found, 200);
  });

  app.openapi(listSongsRoute, async (context) => {
    const viewer = await viewerOf(context.req.raw.headers);

    if (viewer === null) {
      return context.json(NOBODY, 401);
    }

    return context.json(await music.library.listSongs(viewer, context.req.valid("query")), 200);
  });

  app.openapi(listLikedRoute, async (context) => {
    const viewer = await viewerOf(context.req.raw.headers);

    if (viewer === null) {
      return context.json(NOBODY, 401);
    }

    return context.json({ tracks: await music.library.listLiked(viewer) }, 200);
  });

  app.openapi(listGenresRoute, async (context) => {
    const viewer = await viewerOf(context.req.raw.headers);

    if (viewer === null) {
      return context.json(NOBODY, 401);
    }

    return context.json({ genres: await music.library.listGenres(viewer) }, 200);
  });

  app.openapi(listEditorsShelvesRoute, async (context) => {
    const viewer = await viewerOf(context.req.raw.headers);

    if (viewer === null) {
      return context.json(NOBODY, 401);
    }

    return context.json({ shelves: (await music.editors?.read()) ?? [] }, 200);
  });

  app.openapi(listMixesRoute, async (context) => {
    const viewer = await viewerOf(context.req.raw.headers);

    if (viewer === null) {
      return context.json(NOBODY, 401);
    }

    const shown = mixKindsAsked(context.req.valid("query").kinds);
    const mixes = ((await music.mixes?.list(viewer)) ?? []).flatMap(
      (mix) => mixAsShown(mix, shown) ?? [],
    );

    return context.json({ mixes: mixes.map(mixSummaryOf) }, 200);
  });

  app.openapi(listRecentlyPlayedRoute, async (context) => {
    const viewer = await viewerOf(context.req.raw.headers);
    const profileId = profileOf(viewer);

    if (viewer === null) {
      return context.json(NOBODY, 401);
    }

    const places =
      profileId === null || music.playedFrom === undefined
        ? []
        : await music.playedFrom.list(profileId, RECENTLY_PLAYED_READ);
    const idsOf = (kind: MusicPlayedFromKind) =>
      places.flatMap((place) => (place.kind === kind && place.id !== null ? [place.id] : []));
    const shown = mixKindsAsked(context.req.valid("query").kinds);
    const [albums, artists, playlists, mixes] = await Promise.all([
      idsOf("album").length === 0
        ? Promise.resolve([])
        : music.library.listAlbums(viewer, { ids: idsOf("album"), limit: RECENTLY_PLAYED_READ }),
      idsOf("artist").length === 0
        ? Promise.resolve([])
        : music.library.listArtists(viewer, { ids: idsOf("artist"), limit: RECENTLY_PLAYED_READ }),
      idsOf("playlist").length === 0 ? Promise.resolve([]) : music.playlists.list(viewer),
      idsOf("mix").length === 0 || music.mixes === undefined
        ? Promise.resolve([])
        : music.mixes.list(viewer),
    ]);
    const albumById = new Map(albums.map((album) => [album.id, album]));
    const artistById = new Map(artists.map((artist) => [artist.id, artist]));
    const playlistById = new Map(
      playlists
        .filter((playlist) => !playlist.isPreview)
        .map((playlist) => [playlist.id, playlist]),
    );
    const mixById = new Map(
      mixes.flatMap((mix) => {
        const asShown = mixAsShown(mix, shown);

        return asShown === null ? [] : [[asShown.id, mixSummaryOf(asShown)] as const];
      }),
    );
    const items = places.flatMap((place): MusicRecentlyPlayedItem[] => {
      if (place.kind === "liked") {
        return [{ kind: "liked" }];
      }

      const id = place.id ?? "";
      const album = albumById.get(id);
      const artist = artistById.get(id);
      const playlist = playlistById.get(id);
      const mix = mixById.get(id);

      return place.kind === "album" && album !== undefined
        ? [{ kind: "album", album }]
        : place.kind === "artist" && artist !== undefined
          ? [{ kind: "artist", artist }]
          : place.kind === "playlist" && playlist !== undefined
            ? [{ kind: "playlist", playlist }]
            : place.kind === "mix" && mix !== undefined
              ? [{ kind: "mix", mix }]
              : [];
    });

    return context.json({ items: items.slice(0, RECENTLY_PLAYED_SHOWN) }, 200);
  });

  app.openapi(readMixRoute, async (context) => {
    const viewer = await viewerOf(context.req.raw.headers);

    if (viewer === null) {
      return context.json(NOBODY, 401);
    }

    const made = (await music.mixes?.read(viewer, context.req.valid("param").mixId)) ?? null;
    const mix =
      made === null ? null : mixAsShown(made, mixKindsAsked(context.req.valid("query").kinds));

    if (mix === null) {
      return context.json(refuse("error.music.thereIsNoSuchMixToday"), 404);
    }

    const { trackIds, suggested = [], coverUrls = [], faces, ...rest } = mix;
    const isRequested = requestedSongsOf(
      suggested.length > 0 && everyRequest !== undefined ? await everyRequest() : [],
    );

    return context.json(
      {
        ...rest,
        faces: faces.map((face) => ({ ...face, pictureUrl: face.pictureUrl ?? null })),
        coverUrls,
        suggested: suggested.map((song) => ({
          ...song,
          previewUrl: namedPreviewUrl(song),
          seconds: lengthKnownOf(song),
          ...(isRequested(song.artist, song.title) ? { isRequested: true } : {}),
        })),
        trackCount: trackIds.length + suggested.length,
        tracks: await music.library.listTracks(viewer, trackIds),
      },
      200,
    );
  });

  app.get("/api/music/artists/:artistId/story", async (context) => {
    const viewer = await viewerOf(context.req.raw.headers);

    if (viewer === null) {
      return context.json(NOBODY, 401);
    }

    const detail = await music.library.readArtist(viewer, context.req.param("artistId"));

    if (detail === null) {
      return context.json(refuse("error.music.noSuchArtist"), 404);
    }

    const links = await music.library.readArtistLinks(viewer, context.req.param("artistId"));

    return context.json(
      await music.stories.about(
        { name: detail.artist.name, musicBrainzId: links?.musicBrainzId ?? null },
        [...detail.albums, ...detail.appearsOn].map((album) => album.title),
      ),
      200,
    );
  });

  app.get("/api/music/catalogue/covers/:releaseGroupId", async (context) => {
    const viewer = await viewerOf(context.req.raw.headers);

    if (viewer === null) {
      return context.json(NOBODY, 401);
    }

    const title = context.req.query("title");
    const artist = context.req.query("artist");

    if (!isCatalogueId(context.req.param("releaseGroupId")) || !isShortLookup(title, artist)) {
      return context.json(refuse("error.music.noCoverWasFoundForThat"), 404);
    }

    const type = ReleaseTypeSchema.safeParse(context.req.query("type"));
    const hint =
      title === undefined || artist === undefined
        ? null
        : { title, artist, type: type.success ? type.data : null };

    const isKnown = await music.pictures.knowsCover(context.req.param("releaseGroupId"), hint);

    if (!isKnown && !mayStartLookUp(callerOf(viewer, context.req.raw.headers), context.req.url)) {
      return context.body(null, 429, { "retry-after": "60" });
    }

    if (!isKnown && prefersAnAnswerNow(context.req.raw.headers)) {
      void music.pictures.cover(context.req.param("releaseGroupId"), hint).catch(() => null);

      return context.body(null, 202, STILL_LOOKING);
    }

    const picture = await music.pictures.cover(context.req.param("releaseGroupId"), hint);

    return picture === null
      ? context.json(refuse("error.music.noCoverWasFoundForThat"), 404)
      : prefersOnlyWhetherReady(context.req.raw.headers)
        ? context.body(null, 204, ONLY_WHETHER_READY)
        : context.body(picture.body, 200, {
            "content-type": picture.contentType,
            "cache-control": "private, max-age=604800",
            vary: "prefer",
          });
  });

  app.get("/api/music/catalogue/release-covers/:releaseId", async (context) => {
    const viewer = await viewerOf(context.req.raw.headers);

    if (viewer === null) {
      return context.json(NOBODY, 401);
    }

    const title = context.req.query("title");
    const artist = context.req.query("artist");

    if (!isCatalogueId(context.req.param("releaseId")) || !isShortLookup(title, artist)) {
      return context.json(refuse("error.music.noCoverWasFoundForThat"), 404);
    }

    const type = ReleaseTypeSchema.safeParse(context.req.query("type"));
    const hint =
      title === undefined || artist === undefined
        ? null
        : { title, artist, type: type.success ? type.data : null };

    const isKnown = await music.pictures.knowsReleaseCover(context.req.param("releaseId"), hint);

    if (!isKnown && !mayStartLookUp(callerOf(viewer, context.req.raw.headers), context.req.url)) {
      return context.body(null, 429, { "retry-after": "60" });
    }

    if (!isKnown && prefersAnAnswerNow(context.req.raw.headers)) {
      void music.pictures.releaseCover(context.req.param("releaseId"), hint).catch(() => null);

      return context.body(null, 202, STILL_LOOKING);
    }

    const picture = await music.pictures.releaseCover(context.req.param("releaseId"), hint);

    return picture === null
      ? context.json(refuse("error.music.noCoverWasFoundForThat"), 404)
      : prefersOnlyWhetherReady(context.req.raw.headers)
        ? context.body(null, 204, ONLY_WHETHER_READY)
        : context.body(picture.body, 200, {
            "content-type": picture.contentType,
            "cache-control": "private, max-age=604800",
            vary: "prefer",
          });
  });

  app.get("/api/music/catalogue/top-songs", async (context) => {
    const viewer = await viewerOf(context.req.raw.headers);

    if (viewer === null) {
      return context.json(NOBODY, 401);
    }

    const artist = context.req.query("artist") ?? "";

    if (artist.trim() === "" || !isShortLookup(artist, artist) || music.topSongs === undefined) {
      return context.json({ songs: [] }, 200);
    }

    if (!mayStartLookUp(callerOf(viewer, context.req.raw.headers), context.req.url)) {
      return context.body(null, 429, { "retry-after": "60" });
    }

    const top = await music.topSongs(viewer, artist.trim());
    const isRequested = requestedSongsOf(
      top.songs.some((song) => song.track === null) && everyRequest !== undefined
        ? await everyRequest()
        : [],
    );

    return context.json(
      {
        ...top,
        songs: top.songs.map((song) =>
          song.track === null && isRequested(artist.trim(), song.title)
            ? { ...song, isRequested: true }
            : song,
        ),
      },
      200,
    );
  });

  app.get("/api/music/catalogue/deezer-previews/:trackId", async (context) => {
    const viewer = await viewerOf(context.req.raw.headers);

    if (viewer === null) {
      return context.json(NOBODY, 401);
    }

    const trackId = Number(context.req.param("trackId"));

    if (!Number.isSafeInteger(trackId) || trackId <= 0 || music.previews === undefined) {
      return context.json(refuse("error.music.thatPreviewCannotBePlayed"), 404);
    }

    if (!mayStartLookUp(callerOf(viewer, context.req.raw.headers), context.req.url)) {
      return context.body(null, 429, { "retry-after": "60" });
    }

    return passPreviewOn(await music.previews.linkOf(trackId), context.req.raw);
  });

  app.get("/api/music/catalogue/named-previews", async (context) => {
    const viewer = await viewerOf(context.req.raw.headers);

    if (viewer === null) {
      return context.json(NOBODY, 401);
    }

    const title = context.req.query("title") ?? "";
    const artist = context.req.query("artist") ?? "";
    const album = context.req.query("album") ?? "";
    const previews = music.previews;

    if (
      previews === undefined ||
      title.trim() === "" ||
      artist.trim() === "" ||
      !isShortLookup(title, artist, album)
    ) {
      return context.json(refuse("error.music.thatPreviewCannotBePlayed"), 404);
    }

    const song = { title, artist, album: album.trim() === "" ? null : album };
    const isKnown = previews.knows(song);

    if (!isKnown && !mayStartLookUp(callerOf(viewer, context.req.raw.headers), context.req.url)) {
      return context.body(null, 429, { "retry-after": "60" });
    }

    if (!isKnown && prefersAnAnswerNow(context.req.raw.headers)) {
      void previews.find(song).catch(() => null);

      return context.body(null, 202, STILL_LOOKING);
    }

    const found = await previews.find(song).catch(() => undefined);

    if (found === undefined) {
      return context.body(null, 503, STILL_LOOKING);
    }

    if (found === null) {
      return context.json(refuse("error.music.thatPreviewCannotBePlayed"), 404);
    }

    return prefersOnlyWhetherReady(context.req.raw.headers)
      ? context.body(null, 204, ONLY_WHETHER_READY)
      : passPreviewOn(await previews.linkOf(found), context.req.raw);
  });

  app.get("/api/music/catalogue/named-covers", async (context) => {
    const viewer = await viewerOf(context.req.raw.headers);

    if (viewer === null) {
      return context.json(NOBODY, 401);
    }

    const title = context.req.query("title") ?? "";
    const artist = context.req.query("artist") ?? "";

    if (!isShortLookup(title, artist)) {
      return context.json(refuse("error.music.noCoverWasFoundForThat"), 404);
    }

    const typed = ReleaseTypeSchema.safeParse(context.req.query("type"));
    const kind = typed.success ? typed.data : null;
    const isNamed = title.trim() !== "" && artist.trim() !== "";

    const isKnown =
      !isNamed || (await music.pictures.knowsNamedCover({ title, artist, type: kind }));

    if (!isKnown && !mayStartLookUp(callerOf(viewer, context.req.raw.headers), context.req.url)) {
      return context.body(null, 429, { "retry-after": "60" });
    }

    if (!isKnown && prefersAnAnswerNow(context.req.raw.headers)) {
      void music.pictures.namedCover({ title, artist, type: kind }).catch(() => null);

      return context.body(null, 202, STILL_LOOKING);
    }

    const picture = isNamed ? await music.pictures.namedCover({ title, artist, type: kind }) : null;

    return picture === null
      ? context.json(refuse("error.music.noCoverWasFoundForThat"), 404)
      : prefersOnlyWhetherReady(context.req.raw.headers)
        ? context.body(null, 204, ONLY_WHETHER_READY)
        : context.body(picture.body, 200, {
            "content-type": picture.contentType,
            "cache-control": "private, max-age=604800",
            vary: "prefer",
          });
  });

  app.get("/api/music/editors/cities/:place", async (context) => {
    const viewer = await viewerOf(context.req.raw.headers);

    if (viewer === null) {
      return context.json(NOBODY, 401);
    }

    const picture = (await music.cityPictures?.read(context.req.param("place"))) ?? null;

    return picture === null
      ? context.json(refuse("error.music.noPictureWasFoundForThat"), 404)
      : context.body(new Uint8Array(picture).buffer, 200, {
          "content-type": "image/jpeg",
          "cache-control": "private, max-age=604800",
        });
  });

  app.get("/api/music/editors/flags/:country", async (context) => {
    const viewer = await viewerOf(context.req.raw.headers);

    if (viewer === null) {
      return context.json(NOBODY, 401);
    }

    const cover = (await music.flagCovers?.read(context.req.param("country"))) ?? null;

    return cover === null
      ? context.json(refuse("error.music.noPictureWasFoundForThat"), 404)
      : context.body(new Uint8Array(cover).buffer, 200, {
          "content-type": "image/jpeg",
          "cache-control": "private, max-age=604800",
        });
  });

  app.get("/api/music/catalogue/artists/picture", async (context) => {
    const viewer = await viewerOf(context.req.raw.headers);

    if (viewer === null) {
      return context.json(NOBODY, 401);
    }

    const name = context.req.query("name") ?? "";

    if (!isShortLookup(name, context.req.query("cover"))) {
      return context.json(refuse("error.music.noPictureWasFoundForThat"), 404);
    }

    const coverOf = context.req.query("cover") ?? null;
    const isNamed = name.trim() !== "";

    const isKnown = !isNamed || (await music.pictures.knowsArtistPicture(name, coverOf));

    if (!isKnown && !mayStartLookUp(callerOf(viewer, context.req.raw.headers), context.req.url)) {
      return context.body(null, 429, { "retry-after": "60" });
    }

    if (!isKnown && prefersAnAnswerNow(context.req.raw.headers)) {
      void music.pictures.artistPicture(name, coverOf).catch(() => null);

      return context.body(null, 202, STILL_LOOKING);
    }

    const picture = isNamed ? await music.pictures.artistPicture(name, coverOf) : null;

    return picture === null
      ? context.json(refuse("error.music.noPictureWasFoundForThat"), 404)
      : prefersOnlyWhetherReady(context.req.raw.headers)
        ? context.body(null, 204, ONLY_WHETHER_READY)
        : context.body(picture.body, 200, {
            "content-type": picture.contentType,
            "cache-control":
              picture.isStandIn === true ? "private, max-age=60" : "private, max-age=604800",
            vary: "prefer",
          });
  });

  app.get("/api/playlists/:playlistId/artwork", async (context) => {
    const viewer = await viewerOf(context.req.raw.headers);

    if (viewer === null) {
      return context.json(NOBODY, 401);
    }

    const artwork = await music.playlists.readArtwork(viewer, context.req.param("playlistId"));

    if (artwork === null) {
      return context.json(refuse("error.music.thatPlaylistHasNoCoverOf"), 404);
    }

    return context.body(artwork.body.slice().buffer, 200, {
      "content-type": artwork.contentType,
      "cache-control":
        context.req.query("v") === undefined
          ? "private, max-age=60"
          : "private, max-age=31536000, immutable",
    });
  });

  app.put("/api/playlists/:playlistId/artwork", tooBigToRead(ARTWORK_LIMITS), async (context) => {
    const viewer = await viewerOf(context.req.raw.headers);

    if (viewer === null) {
      return context.json(NOBODY, 401);
    }

    const wrong = await music.playlists.saveArtwork(
      viewer,
      context.req.param("playlistId"),
      {
        body: new Uint8Array(await context.req.arrayBuffer()),
        contentType: context.req.header("content-type") ?? "",
      },
      frameFromQuery(context.req.query()),
    );

    if (wrong === "notYours") {
      return context.json(refuse("error.music.thatPlaylistIsNotYoursTo"), 404);
    }

    if (wrong !== null) {
      const said = describePictureFault(wrong, ARTWORK_LIMITS);

      return context.json(bodyOf(said), said.status);
    }

    return context.body(null, 204);
  });

  app.delete("/api/playlists/:playlistId/artwork", async (context) => {
    const viewer = await viewerOf(context.req.raw.headers);

    if (viewer === null) {
      return context.json(NOBODY, 401);
    }

    return (await music.playlists.dropArtwork(viewer, context.req.param("playlistId")))
      ? context.body(null, 204)
      : context.json(refuse("error.music.thatPlaylistIsNotYoursTo"), 404);
  });

  app.openapi(listPicksRoute, async (context) => {
    const viewer = await viewerOf(context.req.raw.headers);

    if (viewer === null) {
      return context.json(NOBODY, 401);
    }

    const { trackIds, limit } = context.req.valid("json");

    return context.json(
      { tracks: await music.library.listPicks(viewer, trackIds, limit ?? PICKS_LIMIT) },
      200,
    );
  });

  app.openapi(searchMusicRoute, async (context) => {
    const viewer = await viewerOf(context.req.raw.headers);

    if (viewer === null) {
      return context.json(NOBODY, 401);
    }

    const typed = context.req.valid("query").q.trim().toLowerCase();
    const [found, playlists] = await Promise.all([
      music.library.search(viewer, typed),
      typed === ""
        ? Promise.resolve([])
        : music.playlists
            .list(viewer)
            .then((listed) => listed.filter((playlist) => !playlist.isPreview)),
    ]);

    return context.json(
      {
        ...found,
        playlists: playlists.filter((playlist) => playlist.name.toLowerCase().includes(typed)),
      },
      200,
    );
  });

  app.openapi(readLyricsRoute, async (context) => {
    const viewer = await viewerOf(context.req.raw.headers);

    if (viewer === null) {
      return context.json(NOBODY, 401);
    }

    const lyrics = await music.library.readLyrics(viewer, context.req.valid("param").trackId);

    return lyrics === null
      ? context.json(refuse("error.music.noLyricsForThatTrack"), 404)
      : context.json(lyrics, 200);
  });

  const castTickets = createDirectTickets<{
    viewer: Viewer;
    trackId: string;
    quality: AudioQuality;
  }>();

  /**
   * Streams a track as a viewer may hear it, at a quality, answering a range where one was asked.
   *
   * @param viewer - Who is listening.
   * @param trackId - The track.
   * @param quality - How much of it to send.
   * @param range - The range asked for, or nothing for the whole file.
   * @returns The track, or a refusal where there is no such track or it could not be read.
   */
  const streamTrack = async (
    viewer: Viewer,
    trackId: string,
    quality: AudioQuality,
    range: string | null,
  ): Promise<Response> => {
    const refusal = (await refusalToPlay?.(viewer, trackId)) ?? null;

    if (refusal !== null) {
      return Response.json(refusal, { status: 403 });
    }

    const file = await music.library.readTrackFile(viewer, trackId);

    if (file === null) {
      return Response.json(refuse("error.common.noSuchTrack"), { status: 404 });
    }

    const streamed = await music.stream(file, renditionFor(file, quality), range);

    if (streamed === null) {
      return Response.json(refuse("error.common.thatTrackCouldNotBeRead"), { status: 404 });
    }

    const headers: Record<string, string> = {
      "content-type": streamed.contentType,
      "accept-ranges": "bytes",
      "cache-control": "private, max-age=3600",
    };

    if (streamed.contentRange !== null) {
      headers["content-range"] = streamed.contentRange;
    }

    if (streamed.contentLength !== null) {
      headers["content-length"] = streamed.contentLength;
    }

    return new Response(streamed.body, {
      status: streamed.status === 206 ? 206 : 200,
      headers,
    });
  };

  app.openapi(streamTrackRoute, async (context) => {
    const viewer = await viewerOf(context.req.raw.headers);

    if (viewer === null) {
      return context.json(NOBODY, 401);
    }

    return streamTrack(
      viewer,
      context.req.valid("param").trackId,
      context.req.valid("query").quality,
      context.req.header("range") ?? null,
    );
  });

  app.openapi(castTrackRoute, async (context) => {
    const viewer = await viewerOf(context.req.raw.headers);

    if (viewer === null) {
      return context.json(NOBODY, 401);
    }

    const { trackId } = context.req.valid("param");

    if ((await music.library.readTrackFile(viewer, trackId)) === null) {
      return context.json(refuse("error.common.noSuchTrack"), 404);
    }

    const ticket = castTickets.issue(
      { viewer, trackId, quality: context.req.valid("query").quality },
      viewer.kind === "account"
        ? `account:${viewer.accountId}`
        : viewer.kind === "guest"
          ? `share:${viewer.shareId}`
          : "server",
    );

    return context.json({ address: `/api/music/cast/${ticket}` }, 200);
  });

  app.openapi(streamCastTrackRoute, async (context) => {
    const ticketed = castTickets.read(context.req.valid("param").ticket);

    if (ticketed === null) {
      return context.json(refuse("error.common.noSuchTrack"), 404);
    }

    return streamTrack(
      ticketed.viewer,
      ticketed.trackId,
      ticketed.quality,
      context.req.header("range") ?? null,
    );
  });

  app.openapi(listDevicesRoute, async (context) => {
    const listener = deviceOwnerOf(await viewerOf(context.req.raw.headers));

    if (listener === null) {
      return context.json(NOBODY, 401);
    }

    return context.json({ devices: music.devices.list(listener) }, 200);
  });

  app.openapi(reportNowPlayingRoute, async (context) => {
    const listener = deviceOwnerOf(await viewerOf(context.req.raw.headers));

    if (listener === null) {
      return context.json(NOBODY, 401);
    }

    const { clientId, nowPlaying } = context.req.valid("json");

    return music.devices.report(listener, clientId, nowPlaying)
      ? context.json({ ok: true }, 200)
      : context.json(refuse("error.common.thatDeviceIsNotConnected"), 404);
  });

  app.openapi(commandDeviceRoute, async (context) => {
    const listener = deviceOwnerOf(await viewerOf(context.req.raw.headers));

    if (listener === null) {
      return context.json(NOBODY, 401);
    }

    const { fromClientId, command } = context.req.valid("json");
    const sent = music.devices.command(
      listener,
      fromClientId,
      context.req.valid("param").clientId,
      command,
    );

    return sent
      ? context.json({ ok: true }, 200)
      : context.json(refuse("error.common.thatDeviceIsNotOneOf"), 404);
  });

  app.openapi(listPlaylistsRoute, async (context) => {
    const viewer = await viewerOf(context.req.raw.headers);

    if (viewer === null) {
      return context.json(NOBODY, 401);
    }

    const listed = await music.playlists.list(viewer);

    return context.json({ playlists: listed.filter((playlist) => !playlist.isPreview) }, 200);
  });

  if (music.imports !== undefined) {
    registerPlaylistImportRoutes(app, { viewerOf, imports: music.imports });
  }

  if (music.folders !== undefined) {
    registerPlaylistFolderRoutes(app, {
      viewerOf,
      folders: music.folders,
      canSee: async (viewer, playlistId) =>
        (await music.playlists.read(viewer, playlistId)) !== null,
    });
  }

  app.openapi(createPlaylistRoute, async (context) => {
    const viewer = await viewerOf(context.req.raw.headers);

    if (profileOf(viewer) === null || viewer === null) {
      return context.json(NO_PROFILE, 401);
    }

    const made = await music.playlists.create(viewer, context.req.valid("json"));

    return made === null ? context.json(NO_PROFILE, 401) : context.json(made, 201);
  });

  app.openapi(readPlaylistRoute, async (context) => {
    const viewer = await viewerOf(context.req.raw.headers);

    if (viewer === null) {
      return context.json(NOBODY, 401);
    }

    const { playlistId } = context.req.valid("param");

    await music.imports?.bringUpToDate(viewer, playlistId);

    const found = await music.playlists.read(viewer, playlistId);

    if (found !== null && coversReadAhead.get(playlistId) === undefined) {
      coversReadAhead.set(playlistId, true);

      const missingSongs = found.entries
        .flatMap((entry) => (entry.missing === null ? [] : [entry.missing]))
        .slice(0, COVERS_READ_AHEAD);

      void (music.imports?.readAgain(playlistId) ?? Promise.resolve())
        .then(async () =>
          music.pictures.findReleaseCovers(
            missingSongs.flatMap((missing) => missing.releaseId ?? []),
          ),
        )
        .catch(() => undefined)
        .then(async () =>
          readAheadAtOnce(missingSongs, COVERS_READ_AT_ONCE, (missing) => {
            const named = {
              title: missing.album ?? missing.title,
              artist: missing.artist,
              type: missing.albumType ?? null,
            };

            return missing.releaseId === null
              ? music.pictures.namedCover(named)
              : music.pictures.releaseCover(missing.releaseId, named);
          }),
        );
    }

    if (found === null) {
      return context.json(refuse("error.music.noSuchPlaylist"), 404);
    }

    const isMissingAny = found.entries.some((entry) => entry.missing !== null);
    const requests = isMissingAny && everyRequest !== undefined ? await everyRequest() : [];

    return context.json(
      {
        ...found,
        entries: markRequestedSongs(found.entries, requests).map((entry) =>
          entry.missing === null || (entry.missing.seconds ?? null) !== null
            ? entry
            : {
                ...entry,
                missing: { ...entry.missing, seconds: lengthKnownOf(entry.missing) },
              },
        ),
      },
      200,
    );
  });

  app.openapi(updatePlaylistRoute, async (context) => {
    const viewer = await viewerOf(context.req.raw.headers);

    if (viewer === null) {
      return context.json(NOBODY, 401);
    }

    const { playlistId } = context.req.valid("param");
    const patch = context.req.valid("json");

    if (patch.rules !== undefined && !(await music.playlists.fillsItself(viewer, playlistId))) {
      return context.json(refuse("error.music.onlyASmartPlaylistHasRules"), 409);
    }

    const changed = await music.playlists.update(viewer, playlistId, patch);

    return changed === null
      ? context.json(refuse("error.music.thatPlaylistIsNotYoursTo"), 404)
      : context.json(changed, 200);
  });

  app.openapi(removePlaylistRoute, async (context) => {
    const viewer = await viewerOf(context.req.raw.headers);

    if (viewer === null) {
      return context.json(NOBODY, 401);
    }

    const removed = await music.playlists.remove(
      viewer,
      context.req.valid("param").playlistId,
      await requires(context.req.raw.headers, "account.manage"),
    );

    return removed
      ? context.json({ removed: true }, 200)
      : context.json(refuse("error.music.thatPlaylistIsNotYoursTo2"), 404);
  });

  app.openapi(addPlaylistEntriesRoute, async (context) => {
    const viewer = await viewerOf(context.req.raw.headers);

    if (viewer === null) {
      return context.json(NOBODY, 401);
    }

    const { playlistId } = context.req.valid("param");

    if (await music.playlists.fillsItself(viewer, playlistId)) {
      return context.json(FILLS_ITSELF, 409);
    }

    const added = await music.playlists.add(
      viewer,
      playlistId,
      context.req.valid("json").mediaItemIds,
    );

    return added === null
      ? context.json(refuse("error.music.thatPlaylistIsNotYoursTo"), 404)
      : context.json({ added }, 200);
  });

  app.openapi(movePlaylistEntryRoute, async (context) => {
    const viewer = await viewerOf(context.req.raw.headers);

    if (viewer === null) {
      return context.json(NOBODY, 401);
    }

    const { playlistId, entryId } = context.req.valid("param");

    if (await music.playlists.fillsItself(viewer, playlistId)) {
      return context.json(FILLS_ITSELF, 409);
    }

    const moved = await music.playlists.move(
      viewer,
      playlistId,
      entryId,
      context.req.valid("json").afterEntryId,
    );

    return moved
      ? context.json({ moved: true }, 200)
      : context.json(refuse("error.music.thatEntryCouldNotBeMoved"), 404);
  });

  app.openapi(linkPlaylistEntryRoute, async (context) => {
    const viewer = await viewerOf(context.req.raw.headers);

    if (viewer === null) {
      return context.json(NOBODY, 401);
    }

    const { playlistId, entryId } = context.req.valid("param");

    if (await music.playlists.fillsItself(viewer, playlistId)) {
      return context.json(FILLS_ITSELF, 409);
    }

    return (await music.playlists.link(
      viewer,
      playlistId,
      entryId,
      context.req.valid("json").trackId,
    ))
      ? context.json({ linked: true }, 200)
      : context.json(refuse("error.music.noSuchEntryOrTrack"), 404);
  });

  app.openapi(unlinkPlaylistEntryRoute, async (context) => {
    const viewer = await viewerOf(context.req.raw.headers);

    if (viewer === null) {
      return context.json(NOBODY, 401);
    }

    const { playlistId, entryId } = context.req.valid("param");

    if (await music.playlists.fillsItself(viewer, playlistId)) {
      return context.json(FILLS_ITSELF, 409);
    }

    return (await music.playlists.unlink(viewer, playlistId, entryId))
      ? context.json({ linked: false }, 200)
      : context.json(refuse("error.music.noSuchEntryOrTrack"), 404);
  });

  app.openapi(dropPlaylistEntryRoute, async (context) => {
    const viewer = await viewerOf(context.req.raw.headers);

    if (viewer === null) {
      return context.json(NOBODY, 401);
    }

    const { playlistId, entryId } = context.req.valid("param");

    if (await music.playlists.fillsItself(viewer, playlistId)) {
      return context.json(FILLS_ITSELF, 409);
    }

    const removed = await music.playlists.drop(viewer, playlistId, entryId);

    return removed
      ? context.json({ removed: true }, 200)
      : context.json(refuse("error.music.thatEntryIsNotInA"), 404);
  });
};

export { registerMusicRoutes };
