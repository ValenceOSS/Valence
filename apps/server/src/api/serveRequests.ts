import { chartedTitles } from "@ValenceServer/requests/catalogue/chartedTitles";
import { isAskedByMe } from "@ValenceContracts/functions/isAskedByMe";
import { findSayingWhy } from "@ValenceServer/sources/findSayingWhy";
import { troubleWatch } from "@ValenceServer/sources/troubleWatch";
import { refuseForTrouble } from "@ValenceServer/sources/refuseForTrouble";
import { heldMusicOf } from "@ValenceServer/requests/arrivals/heldMusicOf";
import { filedInto } from "@ValenceServer/requests/filedInto";
import { withAskerProfiles } from "@ValenceServer/requests/withAskerProfiles";
import type { Message } from "@ValenceI18n/MessageSchema";
import { messageFrom } from "@ValenceI18n/messageFrom";
import { refuseWith } from "@ValenceI18n/refuseWith";
import { bodyOf } from "@ValenceI18n/bodyOf";
import { asTheServer } from "@ValenceServer/visibility/asTheServer";
import {
  approveMediaRequestRoute,
  askForMediaRoute,
  changeMediaRequestRoute,
  listMediaRequestsRoute,
  mediaRequestLogRoute,
  mediaRequestNowRoute,
  mediaRequestReleasesRoute,
  pickMediaReleaseRoute,
  refuseMediaRequestRoute,
  removeMediaRequestRoute,
  joinMediaRequestRoute,
  decideNarrationRoute,
  decideProfileAskRoute,
  handedToRoute,
  handOffDownloadsRoute,
  adminCatalogueRoute,
  adminTitleFilesRoute,
  stopRequestDownloadRoute,
  followRequestItemsRoute,
  retryMediaRequestRoute,
  stopSearchingMediaRequestRoute,
  fulfilMediaRequestRoute,
  draftReleasesRoute,
  searchMissingRoute,
  seriesSeasonsRoute,
  musicCatalogueRoute,
  discoverRoute,
  catalogueBrowseRoute,
  musicChartRoute,
  musicReleasesRoute,
  personWorkRoute,
  similarTitlesRoute,
  bookAboutRoute,
  catalogueGenresRoute,
  decideMediaRequestsRoute,
  liftMediaBlockRoute,
  answerAnimeQuestionRoute,
  dismissAnimeQuestionRoute,
  mediaRequestBlocklistRoute,
  catalogueSearchRoute,
  catalogueSearchPagesRoute,
  missingAlbumsRoute,
  catalogueTitleRoute,
  requestProgressRoute,
  addQualityProfileRoute,
  changeQualityProfileRoute,
  listQualityProfilesRoute,
  profilesOnOfferRoute,
  removeQualityProfileRoute,
  reorderQualityProfilesRoute,
  addArrAppRoute,
  changeArrAppRoute,
  importArrIndexersRoute,
  listArrAppsRoute,
  readArrAppChoicesRoute,
  readArrQueueRoute,
  removeArrAppRoute,
  testArrAppRoute,
  tryArrAppChangeRoute,
  tryArrAppRoute,
  addDownloadClientRoute,
  changeDownloadClientRoute,
  listDownloadClientsRoute,
  readGiveUpRulesRoute,
  changeGiveUpRulesRoute,
  readMusicSourcesRoute,
  changeMusicSourcesRoute,
  fileQueuedDownloadRoute,
  pauseQueuedDownloadRoute,
  readDownloadQueueRoute,
  removeDownloadClientRoute,
  removeQueuedDownloadRoute,
  resumeQueuedDownloadRoute,
  sendReleaseRoute,
  testDownloadClientRoute,
  tryDownloadClientChangeRoute,
  tryDownloadClientRoute,
  addIndexerRoute,
  adminCheckRequestsRoute,
  adminRequestsOverviewRoute,
  changeIndexerRoute,
  listDefinitionsRoute,
  listIndexersRoute,
  readDefinitionRoute,
  refreshDefinitionsRoute,
  removeIndexerRoute,
  requestsAvailabilityRoute,
  searchReleasesRoute,
  testIndexerRoute,
  tryIndexerChangeRoute,
  tryIndexerRoute,
} from "@ValenceServer/routes/RequestsRoute";
import { catalogueEntriesOf } from "@ValenceServer/requests/titles/catalogueEntriesOf";
import type { HandOffDownload } from "@ValenceContracts/schemas/ArrApp";
import type { RequestsAnswer, RequestsClient } from "@ValenceServer/requests/createRequestsClient";
import { ReleaseDownloadRequestSchema } from "@ValenceContracts/schemas/Indexer";
import { readSessionOnce } from "@ValenceServer/auth/readSessionOnce";
import { bookDetailsRoute } from "@ValenceServer/routes/BookDetailsRoute";
import type { MediaRequest, MediaRequestKind } from "@ValenceContracts/schemas/MediaRequest";
import { isMusicRequest } from "@ValenceContracts/functions/isMusicRequest";
import { isAskedBy } from "@ValenceContracts/functions/isAskedBy";
import { seasonsOf } from "@ValenceContracts/functions/seasonsOf";
import { courSeasonsOf } from "@ValenceContracts/functions/courSeasonsOf";
import { describeCatalogueTitle } from "@ValenceServer/requests/catalogue/describeCatalogueTitle";
import { bookAsTitle } from "@ValenceServer/requests/catalogue/discoverShelves";
import { standTitles } from "@ValenceServer/requests/catalogue/standTitles";
import { episodesOnTheWay } from "@ValenceServer/requests/catalogue/episodesOnTheWay";
import { withinReachOf } from "@ValenceServer/requests/catalogue/withinReachOf";
import type { CatalogueMatch } from "@ValenceServer/library/MetadataProvider";
import { titleOfMusicHit } from "@ValenceServer/requests/catalogue/titleOfMusicHit";
import { progressOf } from "@ValenceServer/requests/progressOf";
import { withOfferedProtocol } from "@ValenceServer/plugins/downloadClients/withOfferedProtocol";
import type { AppContext } from "@ValenceServer/api/AppContext";
import type { OpenAPIHono } from "@hono/zod-openapi";
import { refuse } from "@ValenceI18n/refuse";
import { createTrailerParts } from "@ValenceServer/requests/trailers/createTrailerParts";
import { rewritePlaylist } from "@ValenceServer/requests/trailers/rewritePlaylist";
import { typedSegment } from "@ValenceServer/requests/trailers/typedSegment";
import { requestableKindsOf } from "@ValenceContracts/functions/requestableKindsOf";
import { takesSongRequests } from "@ValenceContracts/functions/takesSongRequests";
import { requestableBookFormatsOf } from "@ValenceContracts/functions/requestableBookFormatsOf";
import { bookFormatsFor } from "@ValenceContracts/functions/bookFormatsFor";
import { withLibraryGone } from "@ValenceServer/requests/withLibraryGone";

const NO_SUCH_PLUGIN_CLIENT = refuse("error.downloads.noPluginOffersThatDownloadClient");

const TRAILERS_PREPARED_PER_SHELF = 6;

const A_CATALOGUE_ID = /^\d{1,12}$/u;

const HLS_PLAYLIST = "application/vnd.apple.mpegurl";

const PICTURE_FRAMING_HEADER = "x-valence-picture-framing";

/**
 * Registers the requests endpoints.
 *
 * @param app - The application to register them on.
 * @param context - What they are answered with.
 */
const serveRequests = (app: OpenAPIHono, context: AppContext): void => {
  const {
    plugins,
    auth,
    library,
    requests,
    requestsClient,
    describeForRequest,
    searchMusicCatalogue,
    missingAlbums,
    viewerOf,
    discovery,
    discoveredShelves,
    trailers,
    NOT_STOOD,
    requires,
    requestsOverview,
    NOT_YOURS,
    recheckRequests,
    REQUESTING_OFF,
    reachRequests,
    throughRequests,
    APPROVERS,
    ASKERS,
    SEES_EVERY_REQUEST,
    profilesFor,
    sayRequestsChanged,
    sayOfRequest,
    profileForAsk,
    profileOfAccount,
    catalogueFor,
    draftFor,
    heldFor,
    findInCatalogue,
    sayOfAsk,
    whatMayBeAsked,
    everyRequest,
    settings,
    describeForWebhooks,
    readActing,
    askerOf,
    householdNameFor,
    recordAudit,
    books,
    bookDetails,
  } = context;

  /**
   * The library as somebody may see it when told what stands in it: without what they are refused.
   *
   * @param headers - The request's headers.
   * @returns The lookup to stand titles by.
   */
  const lookupFor = async (headers: Headers) => {
    const viewer = await viewerOf(headers);

    return viewer === null
      ? withinReachOf(discovery.lookup, {
          isItemOutOfReach: () => Promise.resolve(true),
          isSeriesOutOfReach: () => Promise.resolve(true),
        })
      : withinReachOf(discovery.lookup, {
          isItemOutOfReach: (mediaId) => library.isOutOfReach(viewer, mediaId),
          isSeriesOutOfReach: (seriesId) => library.isSeriesOutOfReach(viewer, seriesId),
        });
  };

  const offeredClients = async () =>
    (await plugins?.contributions({ isAdmin: true, isChild: false, grants: new Set() }))
      ?.downloadClients ?? [];

  const requestableKinds = async (): Promise<ReadonlySet<MediaRequestKind>> =>
    new Set(requestableKindsOf(await library.list(asTheServer)));

  const trailerParts = createTrailerParts();

  const playsTrailers = async (): Promise<boolean> => {
    const current = await settings.read();

    return trailers !== null && current.fetchesCatalogueTrailers && current.playsCatalogueTrailers;
  };

  const trailerOf = (kind: "film" | "series", id: string) => ({
    title: `${kind}:${id}`,
    readYouTubeId: async () =>
      (await describeCatalogueTitle(discovery, kind, id))?.trailerKey ?? null,
  });

  app.openapi(requestsAvailabilityRoute, async (context) => {
    if ((await readSessionOnce(auth, context.req.raw.headers)) === null) {
      return context.json(refuse("error.common.nobodyIsSignedIn"), 401);
    }

    const libraries = await library.list(asTheServer);

    return context.json(
      {
        isEnabled: requests !== null,
        kinds: requests === null ? [] : requestableKindsOf(libraries),
        bookFormats: requests === null ? [] : requestableBookFormatsOf(libraries),
        songs:
          requests !== null &&
          (requests.overview().status?.fetchesSongs ?? false) &&
          libraries.some(takesSongRequests),
      },
      200,
    );
  });

  app.openapi(adminRequestsOverviewRoute, async (context) => {
    if (!(await requires(context.req.raw.headers, "requests.manage"))) {
      return context.json(refuse("error.common.thatIsForWhoeverSetsUp"), 403);
    }

    const overview = await requestsOverview();

    return overview === null
      ? context.json(refuse("error.common.requestingIsOff"), 404)
      : context.json(overview, 200);
  });

  app.openapi(adminCatalogueRoute, async (context) => {
    if (!(await requires(context.req.raw.headers, "requests.manage"))) {
      return context.json(refuse("error.common.thatIsForWhoeverSetsUp"), 403);
    }

    const [held, asked, libraries] = await Promise.all([
      discovery.lookup.heldTitles(),
      everyRequest(),
      library.list(asTheServer),
    ]);
    const anime = new Set(
      libraries.filter((entry) => entry.kind === "anime").map((entry) => entry.id),
    );

    return context.json({ entries: catalogueEntriesOf(held, asked, anime) }, 200);
  });

  app.openapi(adminTitleFilesRoute, async (context) => {
    if (!(await requires(context.req.raw.headers, "requests.manage"))) {
      return context.json(refuse("error.common.thatIsForWhoeverSetsUp"), 403);
    }

    const { kind, catalogueId } = context.req.valid("query");

    return context.json(await discovery.lookup.titleFiles(kind, catalogueId), 200);
  });

  app.openapi(adminCheckRequestsRoute, async (context) => {
    if (!(await requires(context.req.raw.headers, "requests.manage"))) {
      return context.json(refuse("error.common.thatIsForWhoeverSetsUp"), 403);
    }

    if (requests === null) {
      return context.json(refuse("error.common.requestingIsOff"), 404);
    }

    await requests.check();

    const overview = await requestsOverview();

    return overview === null
      ? context.json(refuse("error.common.requestingIsOff"), 404)
      : context.json(overview, 200);
  });

  /**
   * Whether whoever is asking may see everybody's requests, rather than only their own.
   *
   * @param headers - The request's headers, which carry who is asking.
   * @returns Whether they see every request.
   */
  const seesEveryRequest = async (headers: Headers): Promise<boolean> =>
    (await Promise.all(SEES_EVERY_REQUEST.map((permission) => requires(headers, permission)))).some(
      Boolean,
    );

  app.openapi(listMediaRequestsRoute, async (context) => {
    const { headers } = context.req.raw;
    const session = await readSessionOnce(auth, headers);
    const answer = await throughRequests(headers, (client) => client.listRequests(), [
      ...ASKERS,
      ...SEES_EVERY_REQUEST,
    ]);

    if (answer.kind !== "answered") {
      return context.json(bodyOf(answer), answer.status);
    }

    const seesAll = await seesEveryRequest(headers);
    const readsSongs = context.req.valid("query").songs === "true";
    const shown = withLibraryGone(
      readsSongs ? answer.value : answer.value.filter((request) => request.kind !== "song"),
      new Set((await library.list(asTheServer)).map((entry) => entry.id)),
    );

    return context.json(
      await withAskerProfiles(
        seesAll ? shown : shown.filter((request) => isAskedBy(request, session?.user.id)),
        profileOfAccount,
      ),
      200,
    );
  });

  app.openapi(askForMediaRoute, async (context) => {
    const { headers } = context.req.raw;
    const asked = context.req.valid("json");
    const isByHand = asked.isPickedByHand || asked.release !== undefined;

    if (isByHand && !(await requires(headers, "requests.manage"))) {
      return context.json(refuse("error.requests.pickingAReleaseIsForWhoever"), 403);
    }

    if (asked.origin === "monitored" && !(await requires(headers, "requests.manage"))) {
      return context.json(refuse("error.requests.followingIsForWhoever"), 403);
    }

    const profile = await profileForAsk(headers, asked);

    if (profile.kind === "refused") {
      return context.json(bodyOf(profile), profile.status);
    }

    const drafted = await draftFor(headers, asked, profile.profileId);
    const answer = await throughRequests(
      headers,
      (client) =>
        drafted.kind === "refused"
          ? Promise.resolve({
              kind: "refused" as const,
              status: drafted.status,
              refusal: bodyOf(drafted),
            })
          : client.addRequest(drafted.draft),
      [isMusicRequest(asked.kind) ? "requests.askMusic" : "requests.ask"],
    );

    if (answer.kind !== "answered") {
      return context.json(bodyOf(answer), answer.status);
    }

    const { request, isNew } = answer.value;

    sayOfAsk(request, isNew, drafted.kind === "drafted" && drafted.draft.isApproved);

    if (isNew) {
      await recordAudit(context, "request.made", request.title, {
        kind: request.kind,
        ...(request.year === null ? {} : { year: request.year.toString() }),
      });
    }

    if (asked.release === undefined || requestsClient === null) {
      return context.json(request, isNew ? 201 : 200);
    }

    const picked = await requestsClient.pickRelease(request.id, asked.release);

    if (picked.kind !== "answered") {
      return context.json(
        refuse("error.requests.askedButNotFetched", {
          problem: picked.kind === "silent" ? picked.reason : messageFrom(picked.refusal),
        }),
        400,
      );
    }

    return context.json(picked.value, isNew ? 201 : 200);
  });

  app.openapi(draftReleasesRoute, async (context) => {
    const { headers } = context.req.raw;
    const asked = context.req.valid("json");
    const profile = await profileForAsk(headers, asked);

    if (profile.kind === "refused") {
      return context.json(bodyOf(profile), profile.status);
    }

    const drafted = await draftFor(headers, asked, profile.profileId);
    const answer = await throughRequests(headers, (client) =>
      drafted.kind === "refused"
        ? Promise.resolve({
            kind: "refused" as const,
            status: drafted.status,
            refusal: bodyOf(drafted),
          })
        : client.releasesForDraft(drafted.draft),
    );

    return answer.kind === "answered"
      ? context.json(answer.value, 200)
      : context.json(bodyOf(answer), answer.status);
  });

  app.openapi(seriesSeasonsRoute, async (context) => {
    const { headers } = context.req.raw;
    const may = (
      await Promise.all(
        ["requests.ask" as const, ...APPROVERS].map((permission) => requires(headers, permission)),
      )
    ).some(Boolean);

    if (!may) {
      return context.json(NOT_YOURS, 403);
    }

    const { tmdbId } = context.req.valid("param");
    const [catalogue, requested, held, matched] = await Promise.all([
      describeForRequest(tmdbId, "series"),
      everyRequest(),
      discovery.lookup.episodesHeld(tmdbId.toString()),
      discovery.lookup.matchedSeasons(tmdbId.toString()),
    ]);

    if (catalogue === null) {
      return context.json(refuse("error.requests.theCatalogueDoesNotKnowThat"), 404);
    }

    const asked = requested.filter(
      (request) => request.kind === "series" && request.tmdbId === tmdbId,
    );
    const anime = catalogue.anime ?? null;

    return context.json(
      anime === null
        ? seasonsOf(catalogue.episodes, asked, held).map((row) => {
            const posterUrl = catalogue.seasonPosters?.find(
              (poster) => poster.season === row.season,
            )?.posterUrl;

            const matchedTo = matched.get(row.season);

            return {
              ...row,
              ...(posterUrl === undefined ? {} : { posterUrl }),
              ...(matchedTo === undefined ? {} : { matchedTo }),
            };
          })
        : courSeasonsOf(
            catalogue.episodes,
            anime,
            asked,
            (await discovery.lookup.seriesFiles(tmdbId.toString())).flatMap((file) =>
              Array.from(
                { length: Math.max(1, (file.lastEpisode ?? file.episode) - file.episode + 1) },
                (_unused, offset) => ({ season: file.season, episode: file.episode + offset }),
              ),
            ),
            matched,
          ),
      200,
    );
  });

  app.openapi(musicCatalogueRoute, async (context) => {
    const { headers } = context.req.raw;
    const may = (
      await Promise.all(
        ["requests.askMusic" as const, ...APPROVERS].map((permission) =>
          requires(headers, permission),
        ),
      )
    ).some(Boolean);

    if (!may) {
      return context.json(NOT_YOURS, 403);
    }

    const { query, kind } = context.req.valid("query");
    const { found, refusal } = await findSayingWhy(() => searchMusicCatalogue(query, kind));

    return refusal === null ? context.json(found, 200) : context.json(refusal, 503);
  });

  app.openapi(discoverRoute, async (context) => {
    if (requestsClient === null) {
      return context.json(REQUESTING_OFF, 404);
    }

    const may = await whatMayBeAsked(context.req.raw.headers);

    if (!may.video && !may.music) {
      return context.json(NOT_YOURS, 403);
    }

    const kinds = await requestableKinds();
    const [discovered, requested] = await Promise.all([
      discoveredShelves.read(may, kinds),
      everyRequest(),
    ]);
    const shelves = discovered.shelves
      .map((shelf) => ({ ...shelf, titles: shelf.titles.filter((title) => kinds.has(title.kind)) }))
      .filter((shelf) => shelf.titles.length > 0);

    if (trailers !== null && (await playsTrailers())) {
      trailers.prepare(
        shelves.flatMap((shelf) =>
          shelf.titles
            .slice(0, TRAILERS_PREPARED_PER_SHELF)
            .flatMap((title) =>
              title.kind === "film" || title.kind === "series"
                ? [trailerOf(title.kind, title.id)]
                : [],
            ),
        ),
      );
    }

    const lookup = await lookupFor(context.req.raw.headers);

    return context.json(
      {
        shelves: await Promise.all(
          shelves.map(async (shelf) => ({
            ...shelf,
            titles: await standTitles(shelf.titles, lookup, requested),
          })),
        ),
        studios: kinds.has("film") ? discovered.studios : [],
      },
      200,
    );
  });

  app.openapi(catalogueBrowseRoute, async (context) => {
    const { kind, list, studio, page, genre, yearFrom, yearTo, minRating } =
      context.req.valid("query");

    if (requestsClient === null) {
      return context.json(REQUESTING_OFF, 404);
    }

    const may = await whatMayBeAsked(context.req.raw.headers);

    if (!may.video) {
      return context.json(NOT_YOURS, 403);
    }

    if (!(await requestableKinds()).has(kind)) {
      return context.json({ titles: [], page, hasMore: false }, 200);
    }

    const browsed = await discovery.browse({
      list,
      kind: kind === "film" ? "movie" : "tv",
      page,
      studio: studio ?? null,
      filters: {
        ...(genre === undefined ? {} : { genre }),
        ...(yearFrom === undefined ? {} : { yearFrom }),
        ...(yearTo === undefined ? {} : { yearTo }),
        ...(minRating === undefined ? {} : { minRating }),
      },
    });

    const titles = browsed.matches.map((match) => ({
      kind,
      id: match.externalId,
      title: match.title,
      subtitle: null,
      year: match.year,
      overview: match.overview,
      posterUrl: match.posterUrl,
    }));

    return context.json(
      {
        titles: await standTitles(
          titles,
          await lookupFor(context.req.raw.headers),
          await everyRequest(),
        ),
        page,
        hasMore: browsed.hasMore,
      },
      200,
    );
  });

  app.openapi(musicChartRoute, async (context) => {
    const { kind, genre, country } = context.req.valid("query");

    if (requestsClient === null) {
      return context.json(REQUESTING_OFF, 404);
    }

    const may = await whatMayBeAsked(context.req.raw.headers);

    if (!may.music) {
      return context.json(NOT_YOURS, 403);
    }

    if (!(await requestableKinds()).has(kind)) {
      return context.json({ titles: [], page: 1, hasMore: false }, 200);
    }

    const charts = await discovery.charts(genre, country);

    return context.json(
      {
        titles: await standTitles(
          chartedTitles(charts, kind),
          await lookupFor(context.req.raw.headers),
          await everyRequest(),
        ),
        page: 1,
        hasMore: false,
      },
      200,
    );
  });

  app.openapi(musicReleasesRoute, async (context) => {
    if (requestsClient === null) {
      return context.json(REQUESTING_OFF, 404);
    }

    const may = await whatMayBeAsked(context.req.raw.headers);

    if (!may.music) {
      return context.json(NOT_YOURS, 403);
    }

    if (!(await requestableKinds()).has("album")) {
      return context.json({ releases: [] }, 200);
    }

    const found = await discovery.musicReleases();
    const stood = await standTitles(
      found.map((one) => one.title),
      await lookupFor(context.req.raw.headers),
      await everyRequest(),
    );

    return context.json(
      {
        releases: found.flatMap((one, at) => {
          const title = stood[at];

          return title === undefined ? [] : [{ title, date: one.date, isOut: one.isOut }];
        }),
      },
      200,
    );
  });

  app.openapi(personWorkRoute, async (context) => {
    if (requestsClient === null) {
      return context.json(REQUESTING_OFF, 404);
    }

    const may = await whatMayBeAsked(context.req.raw.headers);

    if (!may.video) {
      return context.json(NOT_YOURS, 403);
    }

    const [work, kinds] = await Promise.all([
      discovery.personWork(context.req.valid("param").personId),
      requestableKinds(),
    ]);

    const asTitles = (matches: readonly CatalogueMatch[]) =>
      matches.flatMap((match) => {
        const kind = match.kind === "movie" ? ("film" as const) : ("series" as const);

        return kinds.has(kind)
          ? [
              {
                kind,
                id: match.externalId,
                title: match.title,
                subtitle: null,
                year: match.year,
                overview: match.overview,
                posterUrl: match.posterUrl,
              },
            ]
          : [];
      });
    const requests = await everyRequest();
    const lookup = await lookupFor(context.req.raw.headers);
    const [titles, stoodCredits] = await Promise.all([
      standTitles(asTitles(work.titles), lookup, requests),
      standTitles(asTitles(work.timeline), lookup, requests),
    ]);
    const creditOf = new Map(work.timeline.map((credit) => [credit.externalId, credit]));

    return context.json(
      {
        titles,
        timeline: stoodCredits.map((title) => ({
          ...title,
          role: creditOf.get(title.id)?.role ?? null,
          episodeCount: creditOf.get(title.id)?.episodeCount ?? null,
        })),
      },
      200,
    );
  });

  app.openapi(similarTitlesRoute, async (context) => {
    const { kind, id } = context.req.valid("param");

    if (requestsClient === null) {
      return context.json(REQUESTING_OFF, 404);
    }

    const may = await whatMayBeAsked(context.req.raw.headers);

    if (!may.video) {
      return context.json(NOT_YOURS, 403);
    }

    if (!(await requestableKinds()).has(kind)) {
      return context.json({ titles: [] }, 200);
    }

    const matches = await discovery.similarTitles(id, kind === "film" ? "movie" : "tv");

    return context.json(
      {
        titles: await standTitles(
          matches.map((match) => ({
            kind,
            id: match.externalId,
            title: match.title,
            subtitle: null,
            year: match.year,
            overview: match.overview,
            posterUrl: match.posterUrl,
          })),
          await lookupFor(context.req.raw.headers),
          await everyRequest(),
        ),
      },
      200,
    );
  });

  app.openapi(catalogueGenresRoute, async (context) => {
    if (requestsClient === null) {
      return context.json(REQUESTING_OFF, 404);
    }

    const may = await whatMayBeAsked(context.req.raw.headers);

    if (!may.video) {
      return context.json(NOT_YOURS, 403);
    }

    return context.json(
      await discovery.genres(context.req.valid("query").kind === "film" ? "movie" : "tv"),
      200,
    );
  });

  app.openapi(bookDetailsRoute, async (context) => {
    if ((await readSessionOnce(auth, context.req.raw.headers)) === null) {
      return context.json(refuse("error.common.nobodyIsSignedIn"), 401);
    }

    const query = context.req.valid("query");
    const subject =
      query.bookId === undefined || books === undefined
        ? null
        : await books.readMatchSubject(query.bookId);
    const title = subject?.book.title ?? query.title;

    if (title === undefined) {
      return context.json(refuse("error.common.nameABookOrATitle"), 400);
    }

    const found = await bookDetails({
      title,
      author: subject?.book.authors?.[0] ?? query.author ?? null,
      asin: subject?.asin ?? null,
      isHeard:
        subject === null
          ? query.heard === "true"
          : subject.book.layout === "audio" || subject.book.hasAudio === true,
    });

    if (found === null) {
      return context.json(null, 200);
    }

    const [requested, lookup] = await Promise.all([
      everyRequest(),
      lookupFor(context.req.raw.headers),
    ]);
    const [byAuthor, alike] = await Promise.all([
      standTitles(found.byAuthor, lookup, requested),
      standTitles(found.alike, lookup, requested),
    ]);

    return context.json({ ...found, byAuthor, alike }, 200);
  });

  app.openapi(bookAboutRoute, async (context) => {
    const { title, author } = context.req.valid("query");

    if (requestsClient === null) {
      return context.json(REQUESTING_OFF, 404);
    }

    const may = await whatMayBeAsked(context.req.raw.headers);

    if (!may.video) {
      return context.json(NOT_YOURS, 403);
    }

    const about = await discovery.aboutBook(title, author ?? null);

    if (about === null) {
      return context.json(null, 200);
    }

    const requests = await everyRequest();
    const lookup = await lookupFor(context.req.raw.headers);
    const [byAuthor, alike] = await Promise.all([
      standTitles(about.byAuthor.map(bookAsTitle), lookup, requests),
      standTitles(about.alike.map(bookAsTitle), lookup, requests),
    ]);

    return context.json({ ...about, byAuthor, alike }, 200);
  });

  app.openapi(catalogueSearchRoute, async (context) => {
    const { query, kind } = context.req.valid("query");

    if (requestsClient === null) {
      return context.json(REQUESTING_OFF, 404);
    }

    const may = await whatMayBeAsked(context.req.raw.headers);

    if (!(isMusicRequest(kind) ? may.music : may.video)) {
      return context.json(NOT_YOURS, 403);
    }

    if (!(await requestableKinds()).has(kind)) {
      return context.json([], 200);
    }

    const { found, refusal } = await findSayingWhy(() => findInCatalogue(query, kind));

    return refusal === null
      ? context.json(
          await standTitles(found, await lookupFor(context.req.raw.headers), await everyRequest()),
          200,
        )
      : context.json(refusal, 503);
  });

  app.openapi(catalogueSearchPagesRoute, async (context) => {
    const { query, kind, page } = context.req.valid("query");

    if (requestsClient === null) {
      return context.json(REQUESTING_OFF, 404);
    }

    const may = await whatMayBeAsked(context.req.raw.headers);

    if (!may.video) {
      return context.json(NOT_YOURS, 403);
    }

    if (!(await requestableKinds()).has(kind)) {
      return context.json({ titles: [], page, hasMore: false }, 200);
    }

    const searched = await discovery.search({
      query,
      kind: kind === "film" ? "movie" : "tv",
      page,
    });

    const titles = searched.matches.map((match) => ({
      kind,
      id: match.externalId,
      title: match.title,
      subtitle: null,
      year: match.year,
      overview: match.overview,
      posterUrl: match.posterUrl,
    }));

    return context.json(
      {
        titles: await standTitles(
          titles,
          await lookupFor(context.req.raw.headers),
          await everyRequest(),
        ),
        page,
        hasMore: searched.hasMore,
      },
      200,
    );
  });

  app.openapi(missingAlbumsRoute, async (context) => {
    const { headers } = context.req.raw;

    if (requestsClient === null) {
      return context.json(REQUESTING_OFF, 404);
    }

    const viewer = await viewerOf(headers);

    if (
      missingAlbums === null ||
      viewer?.kind !== "account" ||
      !(await whatMayBeAsked(headers)).music
    ) {
      return context.json(NOT_YOURS, 403);
    }

    const match = await missingAlbums.match(viewer, context.req.valid("param").playlistId);

    if (match === null) {
      return context.json(refuse("error.music.noSuchPlaylist"), 404);
    }

    const hits = new Map(
      match.albums.flatMap((album) =>
        album.hit === undefined || album.hit === null
          ? []
          : [[album.hit.musicBrainzId, album.hit] as const],
      ),
    );
    const stood = new Map(
      (
        await standTitles(
          [...hits.values()].map(titleOfMusicHit),
          await lookupFor(context.req.raw.headers),
          hits.size === 0 ? [] : await everyRequest(),
        )
      ).map((title) => [title.id, title] as const),
    );

    return context.json(
      {
        isMatching: match.isMatching,
        albums: match.albums.map((album) => ({
          key: album.key,
          title: album.song.album ?? album.song.title,
          artist: album.song.artist,
          coverUrl: album.song.coverUrl,
          songCount: album.songCount,
          isMatched: album.hit !== undefined,
          found:
            album.hit === undefined || album.hit === null
              ? null
              : (stood.get(album.hit.musicBrainzId) ?? null),
        })),
      },
      200,
    );
  });

  app.get("/api/requests/catalogue/title/:kind/:id/trailer.m3u8", async (context) => {
    const kind = context.req.param("kind");
    const id = context.req.param("id");

    if (
      trailers === null ||
      requestsClient === null ||
      (kind !== "film" && kind !== "series") ||
      !A_CATALOGUE_ID.test(id)
    ) {
      return context.json(refuse("error.playback.noPreviewYet"), 404);
    }

    if (!(await whatMayBeAsked(context.req.raw.headers)).video) {
      return context.json(NOT_YOURS, 403);
    }

    if (!(await playsTrailers())) {
      return context.json(refuse("error.playback.noPreviewYet"), 404);
    }

    const { title, readYouTubeId } = trailerOf(kind, id);
    const readMaster = async () => {
      const url = await trailers.find(title, readYouTubeId);
      const answer = url === null ? null : await fetch(url).catch(() => null);

      return url === null || answer === null || !answer.ok
        ? null
        : { url, text: await answer.text() };
    };
    let master = await readMaster();

    if (master === null) {
      trailers.forget(title);
      master = await readMaster();
    }

    if (master === null) {
      return context.json(refuse("error.playback.noPreviewYet"), 404);
    }

    const token = trailerParts.open();
    const framing = trailers.framingOf(title);

    return context.body(
      rewritePlaylist(master.text, master.url, (url, isPlaylist) =>
        trailerParts.addressOf(token, url, isPlaylist),
      ),
      200,
      {
        "content-type": HLS_PLAYLIST,
        "cache-control": "no-store",
        ...(framing === null
          ? {}
          : {
              [PICTURE_FRAMING_HEADER]: [
                framing.wide,
                framing.high,
                framing.top,
                framing.right,
                framing.bottom,
                framing.left,
              ].join(","),
            }),
      },
    );
  });

  app.get("/api/requests/trailers/:token/:part", async (context) => {
    const token = context.req.param("token");
    const part = context.req.param("part");
    const url = trailerParts.urlOf(token, part);
    const answer = url === null ? null : await fetch(url).catch(() => null);

    if (url === null || answer === null || !answer.ok || answer.body === null) {
      await answer?.body?.cancel();

      return context.json(refuse("error.playback.noPreviewYet"), 404);
    }

    if (part.endsWith(".m3u8")) {
      return context.body(
        rewritePlaylist(await answer.text(), url, (inside, isPlaylist) =>
          trailerParts.addressOf(token, inside, isPlaylist),
        ),
        200,
        { "content-type": HLS_PLAYLIST, "cache-control": "no-store" },
      );
    }

    const typed = await typedSegment(answer.body, answer.headers.get("content-type"));
    const headers = {
      "content-type": typed.contentType,
      "cache-control": "private, max-age=3600",
      ...(answer.headers.get("content-length") === null
        ? {}
        : { "content-length": answer.headers.get("content-length") ?? "" }),
    };

    if (context.req.method === "HEAD") {
      await typed.body.cancel();

      return context.body(null, 200, headers);
    }

    return context.body(typed.body, 200, headers);
  });

  app.openapi(catalogueTitleRoute, async (context) => {
    const { kind, id } = context.req.valid("param");

    if (requestsClient === null) {
      return context.json(REQUESTING_OFF, 404);
    }

    const may = await whatMayBeAsked(context.req.raw.headers);

    if (!(isMusicRequest(kind) ? may.music : may.video)) {
      return context.json(NOT_YOURS, 403);
    }

    const region = (await settings.read()).certificationRegion;
    const { value: described, trouble } = await troubleWatch.during(() =>
      describeCatalogueTitle(discovery, kind, id, region),
    );

    if (described === null) {
      return trouble === null
        ? context.json(refuse("error.common.theCatalogueDoesNotKnowThat"), 404)
        : context.json(refuseForTrouble(trouble), 503);
    }

    const requests = await everyRequest();
    const [stood] = await standTitles(
      [described],
      await lookupFor(context.req.raw.headers),
      requests,
    );
    const standing = stood?.standing ?? NOT_STOOD;

    return context.json(
      {
        ...described,
        standing,
        episodesOnTheWay: episodesOnTheWay(
          requests.find((request) => request.id === standing.requestId),
        ),
      },
      200,
    );
  });

  app.openapi(requestProgressRoute, async (context) => {
    const { headers } = context.req.raw;
    const session = await readSessionOnce(auth, headers);
    const seesAll = await seesEveryRequest(headers);
    const answer = await throughRequests(
      headers,
      async (client) => {
        const listed = await client.listRequests();

        if (listed.kind !== "answered") {
          return listed;
        }

        const queue = await client.downloads();

        return {
          kind: "answered" as const,
          value: progressOf(
            seesAll
              ? listed.value
              : listed.value.filter((request) => isAskedBy(request, session?.user.id)),
            queue.kind === "answered" ? queue.value.downloads : [],
          ),
        };
      },
      [...ASKERS, ...SEES_EVERY_REQUEST],
    );

    return answer.kind === "answered"
      ? context.json(answer.value, 200)
      : context.json(bodyOf(answer), answer.status);
  });

  app.openapi(searchMissingRoute, async (context) => {
    const answer = await throughRequests(context.req.raw.headers, (client) =>
      client.searchMissing(),
    );

    return answer.kind === "answered"
      ? context.json(answer.value, 200)
      : context.json(bodyOf(answer), answer.status);
  });

  app.openapi(changeMediaRequestRoute, async (context) => {
    const { id } = context.req.valid("param");
    const change = context.req.valid("json");
    const answer = await throughRequests(
      context.req.raw.headers,
      async (client) => {
        const asksTheCatalogue =
          change.seasons !== undefined ||
          change.followsNewSeasons !== undefined ||
          change.releaseTypes !== undefined ||
          change.upgradesToLossless !== undefined ||
          change.courOrder !== undefined;

        if (
          !asksTheCatalogue &&
          change.libraryId === undefined &&
          change.bookFormats === undefined
        ) {
          return client.changeRequest(id, { change: filedInto(change, undefined) });
        }

        const found = await client.findRequest(id);

        if (found.kind !== "answered") {
          return found;
        }

        const libraryId = change.libraryId ?? found.value.libraryId;
        const into = (await library.list(asTheServer)).find((entry) => entry.id === libraryId);

        if (change.libraryId !== undefined && into === undefined) {
          return {
            kind: "refused" as const,
            status: 404 as const,
            refusal: refuse("error.common.noSuchLibrary"),
          };
        }

        const isBook = found.value.kind === "book" || found.value.kind === "bookSeries";
        const fitted =
          isBook && into !== undefined
            ? {
                ...change,
                bookFormats: bookFormatsFor(
                  change.bookFormats ?? found.value.bookFormats ?? ["ebook"],
                  into.kind,
                ),
              }
            : change;
        const catalogue = asksTheCatalogue
          ? await catalogueFor({
              ...found.value,
              courOrder: change.courOrder ?? found.value.courOrder ?? null,
              asAnime: into?.kind === "anime",
            })
          : null;

        return client.changeRequest(id, {
          change: filedInto(fitted, change.libraryId === undefined ? undefined : into),
          ...(catalogue === null ? {} : { catalogue }),
          held:
            found.value.kind === "series" && found.value.tmdbId !== null && into !== undefined
              ? await heldFor(into, found.value.tmdbId)
              : catalogue === null
                ? null
                : await heldMusicOf(discovery.lookup, found.value.kind, catalogue),
        });
      },
      APPROVERS,
    );

    return answer.kind === "answered"
      ? context.json(answer.value, 200)
      : context.json(bodyOf(answer), answer.status);
  });

  /**
   * Removes a request after deleting the files it filed, then has its library read again, so what
   * was deleted leaves the library too.
   *
   * @param client - The requests service.
   * @param id - The request.
   * @returns What the service answered.
   */
  /**
   * Whether a request is worked through the connected app it was handed to — its releases,
   * downloads, blocklist and following — because the admin chose to control connected apps from
   * here.
   *
   * @param client - The requests service.
   * @param id - The request.
   * @returns Whether to go through the app.
   */
  const isThroughItsApp = async (client: RequestsClient, id: string): Promise<boolean> => {
    if (!(await settings.read()).controlsConnectedApps) {
      return false;
    }

    const found = await client.findRequest(id);

    return found.kind === "answered" && found.value.isHandedOff === true;
  };

  /**
   * Lets the connected app a request was handed to stop monitoring it, where Valence controls the
   * app, before the request goes. An app already gone lets it go regardless.
   *
   * @param client - The requests service.
   * @param id - The request.
   * @returns Why it could not, or null where it may go.
   */
  const letGoInItsApp = async (
    client: RequestsClient,
    id: string,
  ): Promise<Exclude<RequestsAnswer<null>, { kind: "answered" }> | null> => {
    if (!(await isThroughItsApp(client, id))) {
      return null;
    }

    const released = await client.handOffRelease(id);

    return released.kind === "answered" || (released.kind === "refused" && released.status === 404)
      ? null
      : released;
  };

  /**
   * Refuses a request, letting the connected app it was handed to stop monitoring it first where
   * Valence controls the app.
   *
   * @param client - The requests service.
   * @param id - The request.
   * @param reason - Why, for whoever asked.
   * @returns The request refused, or why it could not be.
   */
  const refuseLettingGo = async (
    client: RequestsClient,
    id: string,
    reason: string,
  ): Promise<RequestsAnswer<MediaRequest>> =>
    (await letGoInItsApp(client, id)) ?? client.refuseRequest(id, reason);

  const removeWithFiles = async (
    client: RequestsClient,
    id: string,
  ): Promise<RequestsAnswer<null>> => {
    const found = await client.findRequest(id);

    if (found.kind !== "answered") {
      return found;
    }

    const deleted = await client.deleteFiled(id);

    if (deleted.kind !== "answered") {
      return deleted;
    }

    const removed = await client.removeRequest(id, true);

    if (deleted.value.folders.length > 0) {
      await library.scan(found.value.libraryId, false);
    }

    return removed;
  };

  app.openapi(removeMediaRequestRoute, async (context) => {
    const { headers } = context.req.raw;
    const { id } = context.req.valid("param");
    const isDeletingFiles = context.req.valid("query").deleteFiles === "true";
    const isManager = await requires(headers, "requests.manage");
    const session = await readSessionOnce(auth, headers);
    const removing = await requestsClient?.findRequest(id);
    const answer = await throughRequests(
      headers,
      async (client) => {
        if (isManager) {
          const kept = await letGoInItsApp(client, id);

          if (kept !== null) {
            return kept;
          }

          return isDeletingFiles ? removeWithFiles(client, id) : client.removeRequest(id, true);
        }

        const found = await client.findRequest(id);

        if (found.kind !== "answered") {
          return found;
        }

        const userId = session?.user.id;
        const profileId = (await readActing(headers))?.profile?.id ?? null;

        if (userId === undefined || !isAskedByMe(found.value, { accountId: userId, profileId })) {
          return {
            kind: "refused",
            status: 404,
            refusal: refuse("error.requests.noSuchRequest"),
          };
        }

        if (found.value.state === "filed" || found.value.state === "available") {
          return {
            kind: "refused",
            status: 400,
            refusal: refuse("error.requests.itIsInTheLibraryAlready"),
          };
        }

        if (found.value.alsoAskedBy.length === 0 && !found.value.isFollowed) {
          return (await letGoInItsApp(client, id)) ?? client.removeRequest(id, true);
        }

        const left = await client.leaveRequest(id, userId, profileId);

        return left.kind === "answered" ? { kind: "answered", value: null } : left;
      },
      ["requests.manage", ...ASKERS],
    );

    if (answer.kind === "answered") {
      sayRequestsChanged();
      await recordAudit(
        context,
        isManager ? "request.removed" : "request.cancelled",
        removing?.kind === "answered" ? removing.value.title : null,
        isDeletingFiles ? { files: "deleted" } : null,
      );
    }

    return answer.kind === "answered"
      ? context.body(null, 204)
      : context.json(bodyOf(answer), answer.status);
  });

  app.openapi(joinMediaRequestRoute, async (context) => {
    const { headers } = context.req.raw;
    const { id } = context.req.valid("param");
    const session = await readSessionOnce(auth, headers);
    const found = await throughRequests(headers, (client) => client.findRequest(id), ASKERS);

    if (found.kind !== "answered") {
      return context.json(bodyOf(found), found.status);
    }

    const needs = isMusicRequest(found.value.kind) ? "requests.askMusic" : "requests.ask";

    if (session === null || !(await requires(headers, needs))) {
      return context.json(refuse("error.requests.thisAccountMayNotRequestThat"), 403);
    }

    const answer = await throughRequests(
      headers,
      async (client) =>
        client.joinRequest(id, {
          id: session.user.id,
          name: await householdNameFor(session.user),
          askingProfile: (await askerOf(headers).askingProfile?.()) ?? null,
        }),
      [needs],
    );

    if (answer.kind === "answered") {
      sayRequestsChanged();
    }

    return answer.kind === "answered"
      ? context.json(answer.value, 200)
      : context.json(bodyOf(answer), answer.status);
  });

  app.openapi(stopRequestDownloadRoute, async (context) => {
    const { id, downloadId } = context.req.valid("param");
    const answer = await throughRequests(
      context.req.raw.headers,
      async (client) =>
        (await isThroughItsApp(client, id))
          ? client.handOffStop(id, downloadId, context.req.valid("json"))
          : client.stopDownload(id, downloadId, context.req.valid("json")),
      ["requests.manage"],
    );

    if (answer.kind === "answered") {
      sayRequestsChanged();
    }

    return answer.kind === "answered"
      ? context.json(answer.value, 200)
      : context.json(bodyOf(answer), answer.status);
  });

  app.openapi(followRequestItemsRoute, async (context) => {
    const answer = await throughRequests(
      context.req.raw.headers,
      async (client) => {
        const { id } = context.req.valid("param");

        return (await isThroughItsApp(client, id))
          ? client.handOffFollow(id, context.req.valid("json"))
          : client.followItems(id, context.req.valid("json"));
      },
      ["requests.manage"],
    );

    if (answer.kind === "answered") {
      sayRequestsChanged();
    }

    return answer.kind === "answered"
      ? context.json(answer.value, 200)
      : context.json(bodyOf(answer), answer.status);
  });

  app.openapi(handedToRoute, async (context) => {
    const answer = await throughRequests(
      context.req.raw.headers,
      (client) => client.handedTo(context.req.valid("param").id),
      ["requests.manage"],
    );

    return answer.kind === "answered"
      ? context.json(answer.value, 200)
      : context.json(bodyOf(answer), answer.status);
  });

  app.openapi(handOffDownloadsRoute, async (context) => {
    const { id } = context.req.valid("param");
    const answer = await throughRequests(
      context.req.raw.headers,
      async (client): Promise<RequestsAnswer<HandOffDownload[]>> =>
        (await isThroughItsApp(client, id))
          ? client.handOffDownloads(id)
          : { kind: "answered", value: [] },
      ["requests.manage"],
    );

    return answer.kind === "answered"
      ? context.json(answer.value, 200)
      : context.json(bodyOf(answer), answer.status);
  });

  app.openapi(decideNarrationRoute, async (context) => {
    const answer = await throughRequests(
      context.req.raw.headers,
      (client) => client.decideNarration(context.req.valid("param").id, context.req.valid("json")),
      ["requests.manage"],
    );

    if (answer.kind === "answered") {
      sayRequestsChanged();
    }

    return answer.kind === "answered"
      ? context.json(answer.value, 200)
      : context.json(bodyOf(answer), answer.status);
  });

  app.openapi(decideProfileAskRoute, async (context) => {
    const answer = await throughRequests(
      context.req.raw.headers,
      (client) => client.decideProfileAsk(context.req.valid("param").id, context.req.valid("json")),
      ["requests.manage"],
    );

    if (answer.kind === "answered") {
      sayRequestsChanged();
    }

    return answer.kind === "answered"
      ? context.json(answer.value, 200)
      : context.json(bodyOf(answer), answer.status);
  });

  app.openapi(approveMediaRequestRoute, async (context) => {
    const { headers } = context.req.raw;
    const session = await readSessionOnce(auth, headers);
    const answer = await throughRequests(
      headers,
      (client) => client.approveRequest(context.req.valid("param").id),
      APPROVERS,
    );

    if (answer.kind !== "answered") {
      return context.json(bodyOf(answer), answer.status);
    }

    sayOfRequest({
      event: "requests.approved",
      data: {
        title: answer.value.title,
        approvedBy: session?.user.name ?? null,
        request: await describeForWebhooks(answer.value),
      },
    });
    await recordAudit(context, "request.approved", answer.value.title);

    return context.json(answer.value, 200);
  });

  app.openapi(refuseMediaRequestRoute, async (context) => {
    const { reason } = context.req.valid("json");
    const answer = await throughRequests(
      context.req.raw.headers,
      (client) => refuseLettingGo(client, context.req.valid("param").id, reason),
      APPROVERS,
    );

    if (answer.kind !== "answered") {
      return context.json(bodyOf(answer), answer.status);
    }

    sayOfRequest({
      event: "requests.refused",
      data: {
        title: answer.value.title,
        reason: answer.value.refusedBecause?.message ?? null,
        request: await describeForWebhooks(answer.value),
      },
    });
    await recordAudit(
      context,
      "request.refused",
      answer.value.title,
      reason === "" ? null : { reason },
    );

    return context.json(answer.value, 200);
  });

  app.openapi(retryMediaRequestRoute, async (context) => {
    const answer = await throughRequests(context.req.raw.headers, (client) =>
      client.retryRequest(context.req.valid("param").id, context.req.valid("query")),
    );

    if (answer.kind === "answered") {
      sayRequestsChanged();
    }

    return answer.kind === "answered"
      ? context.json(answer.value, 200)
      : context.json(bodyOf(answer), answer.status);
  });

  app.openapi(stopSearchingMediaRequestRoute, async (context) => {
    const answer = await throughRequests(context.req.raw.headers, (client) =>
      client.stopSearching(context.req.valid("param").id),
    );

    if (answer.kind === "answered") {
      sayRequestsChanged();
    }

    return answer.kind === "answered"
      ? context.json(answer.value, 200)
      : context.json(bodyOf(answer), answer.status);
  });

  app.openapi(fulfilMediaRequestRoute, async (context) => {
    const answer = await throughRequests(context.req.raw.headers, (client) =>
      client.fulfilRequest(context.req.valid("param").id),
    );

    if (answer.kind === "answered") {
      sayRequestsChanged();
    }

    return answer.kind === "answered"
      ? context.json(answer.value, 200)
      : context.json(bodyOf(answer), answer.status);
  });

  app.openapi(mediaRequestLogRoute, async (context) => {
    const answer = await throughRequests(
      context.req.raw.headers,
      (client) => client.requestLog(context.req.valid("param").id),
      APPROVERS,
    );

    return answer.kind === "answered"
      ? context.json(answer.value, 200)
      : context.json(bodyOf(answer), answer.status);
  });

  app.openapi(mediaRequestNowRoute, async (context) => {
    const answer = await throughRequests(
      context.req.raw.headers,
      (client) => client.requestNow(context.req.valid("param").id),
      APPROVERS,
    );

    return answer.kind === "answered"
      ? context.json(answer.value, 200)
      : context.json(bodyOf(answer), answer.status);
  });

  app.openapi(mediaRequestBlocklistRoute, async (context) => {
    const answer = await throughRequests(
      context.req.raw.headers,
      async (client) => {
        const { id } = context.req.valid("param");

        return (await isThroughItsApp(client, id))
          ? client.handOffBlocklist(id)
          : client.requestBlocklist(id);
      },
      APPROVERS,
    );

    return answer.kind === "answered"
      ? context.json(answer.value, 200)
      : context.json(bodyOf(answer), answer.status);
  });

  app.openapi(liftMediaBlockRoute, async (context) => {
    const { id, blockId } = context.req.valid("param");
    const answer = await throughRequests(
      context.req.raw.headers,
      async (client) =>
        (await isThroughItsApp(client, id))
          ? client.handOffLift(id, blockId)
          : client.liftBlock(id, blockId),
      APPROVERS,
    );

    return answer.kind === "answered"
      ? context.body(null, 204)
      : context.json(bodyOf(answer), answer.status);
  });

  app.openapi(decideMediaRequestsRoute, async (context) => {
    const { headers } = context.req.raw;
    const mayDecide = await Promise.all(
      APPROVERS.map((permission) => requires(headers, permission)),
    );

    if (!mayDecide.includes(true)) {
      return context.json(NOT_YOURS, 403);
    }

    if (requestsClient === null) {
      return context.json(REQUESTING_OFF, 404);
    }

    const { ids, decision, reason } = context.req.valid("json");
    const decided: MediaRequest[] = [];
    const refused: { id: string; problem: Message }[] = [];

    for (const id of ids) {
      const answer = await throughRequests(
        context.req.raw.headers,
        (client) =>
          decision === "approve" ? client.approveRequest(id) : refuseLettingGo(client, id, reason),
        APPROVERS,
      );

      if (answer.kind === "answered") {
        decided.push(answer.value);
        await recordAudit(
          context,
          decision === "approve" ? "request.approved" : "request.refused",
          answer.value.title,
          decision === "approve" || reason === "" ? null : { reason },
        );
      } else {
        refused.push({ id, problem: messageFrom(answer) });
      }
    }

    if (decided.length === 0 && refused.length > 0) {
      return context.json(
        refused[0] === undefined
          ? refuse("server.requests.nothingCouldBeDecided")
          : refuseWith(refused[0].problem),
        502,
      );
    }

    return context.json({ decided, refused }, 200);
  });

  app.openapi(mediaRequestReleasesRoute, async (context) => {
    const { id } = context.req.valid("param");
    const answer = await throughRequests(context.req.raw.headers, async (client) =>
      (await isThroughItsApp(client, id))
        ? client.handOffReleases(id)
        : client.requestReleases(id, context.req.valid("query")),
    );

    return answer.kind === "answered"
      ? context.json(answer.value, 200)
      : context.json(bodyOf(answer), answer.status);
  });

  app.openapi(pickMediaReleaseRoute, async (context) => {
    const { id } = context.req.valid("param");
    const { release, keepsBoth } = context.req.valid("json");
    const answer = await throughRequests(context.req.raw.headers, async (client) =>
      (await isThroughItsApp(client, id))
        ? client.handOffPick(id, release)
        : client.pickRelease(id, release, keepsBoth === true),
    );

    return answer.kind === "answered"
      ? context.json(answer.value, 200)
      : context.json(bodyOf(answer), answer.status);
  });

  app.openapi(answerAnimeQuestionRoute, async (context) => {
    const { id, questionId } = context.req.valid("param");
    const answered = context.req.valid("json");
    const answer = await throughRequests(context.req.raw.headers, (client) =>
      client.answerQuestion(id, questionId, answered),
    );

    return answer.kind === "answered"
      ? context.json(answer.value, 200)
      : context.json(bodyOf(answer), answer.status);
  });

  app.openapi(dismissAnimeQuestionRoute, async (context) => {
    const { id, questionId } = context.req.valid("param");
    const answer = await throughRequests(context.req.raw.headers, (client) =>
      client.dismissQuestion(id, questionId),
    );

    return answer.kind === "answered"
      ? context.json(answer.value, 200)
      : context.json(bodyOf(answer), answer.status);
  });

  app.openapi(profilesOnOfferRoute, async (context) => {
    const { kind, libraryId, tmdbId } = context.req.valid("query");
    const answer = await profilesFor(context.req.raw.headers, kind, libraryId, tmdbId);

    return answer.kind === "answered"
      ? context.json(answer.value, 200)
      : context.json(bodyOf(answer), answer.status);
  });

  app.openapi(listQualityProfilesRoute, async (context) => {
    const answer = await throughRequests(context.req.raw.headers, (client) =>
      client.listProfiles(),
    );

    return answer.kind === "answered"
      ? context.json(answer.value, 200)
      : context.json(bodyOf(answer), answer.status);
  });

  app.openapi(addQualityProfileRoute, async (context) => {
    const answer = await throughRequests(context.req.raw.headers, (client) =>
      client.addProfile(context.req.valid("json")),
    );

    return answer.kind === "answered"
      ? context.json(answer.value, 201)
      : context.json(bodyOf(answer), answer.status);
  });

  app.openapi(changeQualityProfileRoute, async (context) => {
    const answer = await throughRequests(context.req.raw.headers, (client) =>
      client.changeProfile(context.req.valid("param").id, context.req.valid("json")),
    );

    return answer.kind === "answered"
      ? context.json(answer.value, 200)
      : context.json(bodyOf(answer), answer.status);
  });

  app.openapi(reorderQualityProfilesRoute, async (context) => {
    const answer = await throughRequests(context.req.raw.headers, (client) =>
      client.reorderProfiles(context.req.valid("json")),
    );

    return answer.kind === "answered"
      ? context.json(answer.value, 200)
      : context.json(bodyOf(answer), answer.status);
  });

  app.openapi(removeQualityProfileRoute, async (context) => {
    const answer = await throughRequests(context.req.raw.headers, (client) =>
      client.removeProfile(context.req.valid("param").id),
    );

    return answer.kind === "answered"
      ? context.body(null, 204)
      : context.json(bodyOf(answer), answer.status);
  });

  app.openapi(listDownloadClientsRoute, async (context) => {
    const answer = await throughRequests(context.req.raw.headers, (client) => client.listClients());

    return answer.kind === "answered"
      ? context.json(answer.value, 200)
      : context.json(bodyOf(answer), answer.status);
  });

  app.openapi(listArrAppsRoute, async (context) => {
    const answer = await throughRequests(
      context.req.raw.headers,
      (client) => client.listArrApps(),
      ["requests.manage", "library.edit"],
    );

    return answer.kind === "answered"
      ? context.json(answer.value, 200)
      : context.json(bodyOf(answer), answer.status);
  });

  app.openapi(addArrAppRoute, async (context) => {
    const answer = await throughRequests(context.req.raw.headers, (client) =>
      client.addArrApp(context.req.valid("json")),
    );

    return answer.kind === "answered"
      ? context.json(answer.value, 201)
      : context.json(bodyOf(answer), answer.status);
  });

  app.openapi(tryArrAppRoute, async (context) => {
    const answer = await throughRequests(context.req.raw.headers, (client) =>
      client.tryArrApp(context.req.valid("json")),
    );

    return answer.kind === "answered"
      ? context.json(answer.value, 200)
      : context.json(bodyOf(answer), answer.status);
  });

  app.openapi(readArrQueueRoute, async (context) => {
    const answer = await throughRequests(context.req.raw.headers, (client) => client.arrQueue());

    return answer.kind === "answered"
      ? context.json(answer.value, 200)
      : context.json(bodyOf(answer), answer.status);
  });

  app.openapi(changeArrAppRoute, async (context) => {
    const answer = await throughRequests(context.req.raw.headers, (client) =>
      client.changeArrApp(context.req.valid("param").id, context.req.valid("json")),
    );

    return answer.kind === "answered"
      ? context.json(answer.value, 200)
      : context.json(bodyOf(answer), answer.status);
  });

  app.openapi(removeArrAppRoute, async (context) => {
    const answer = await throughRequests(context.req.raw.headers, (client) =>
      client.removeArrApp(context.req.valid("param").id),
    );

    return answer.kind === "answered"
      ? context.body(null, 204)
      : context.json(bodyOf(answer), answer.status);
  });

  app.openapi(testArrAppRoute, async (context) => {
    const answer = await throughRequests(context.req.raw.headers, (client) =>
      client.testArrApp(context.req.valid("param").id),
    );

    return answer.kind === "answered"
      ? context.json(answer.value, 200)
      : context.json(bodyOf(answer), answer.status);
  });

  app.openapi(tryArrAppChangeRoute, async (context) => {
    const answer = await throughRequests(context.req.raw.headers, (client) =>
      client.tryArrApp(context.req.valid("json"), context.req.valid("param").id),
    );

    return answer.kind === "answered"
      ? context.json(answer.value, 200)
      : context.json(bodyOf(answer), answer.status);
  });

  app.openapi(readArrAppChoicesRoute, async (context) => {
    const answer = await throughRequests(
      context.req.raw.headers,
      (client) => client.arrAppChoices(context.req.valid("param").id),
      ["requests.manage", "library.edit"],
    );

    return answer.kind === "answered"
      ? context.json(answer.value, 200)
      : context.json(bodyOf(answer), answer.status);
  });

  app.openapi(importArrIndexersRoute, async (context) => {
    const answer = await throughRequests(context.req.raw.headers, (client) =>
      client.importArrIndexers(context.req.valid("param").id),
    );

    return answer.kind === "answered"
      ? context.json(answer.value, 200)
      : context.json(bodyOf(answer), answer.status);
  });

  app.openapi(readGiveUpRulesRoute, async (context) => {
    const answer = await throughRequests(context.req.raw.headers, (client) =>
      client.readGiveUpRules(),
    );

    return answer.kind === "answered"
      ? context.json(answer.value, 200)
      : context.json(bodyOf(answer), answer.status);
  });

  app.openapi(changeGiveUpRulesRoute, async (context) => {
    const answer = await throughRequests(context.req.raw.headers, (client) =>
      client.changeGiveUpRules(context.req.valid("json")),
    );

    return answer.kind === "answered"
      ? context.json(answer.value, 200)
      : context.json(bodyOf(answer), answer.status);
  });

  app.openapi(readMusicSourcesRoute, async (context) => {
    const answer = await throughRequests(context.req.raw.headers, (client) =>
      client.readMusicSources(),
    );

    return answer.kind === "answered"
      ? context.json(answer.value, 200)
      : context.json(bodyOf(answer), answer.status);
  });

  app.openapi(changeMusicSourcesRoute, async (context) => {
    const answer = await throughRequests(context.req.raw.headers, (client) =>
      client.changeMusicSources(context.req.valid("json")),
    );

    return answer.kind === "answered"
      ? context.json(answer.value, 200)
      : context.json(bodyOf(answer), answer.status);
  });

  app.openapi(addDownloadClientRoute, async (context) => {
    const body = withOfferedProtocol(context.req.valid("json"), await offeredClients());

    if (body === null) {
      return context.json(NO_SUCH_PLUGIN_CLIENT, 400);
    }

    const answer = await throughRequests(context.req.raw.headers, (client) =>
      client.addClient(body),
    );

    return answer.kind === "answered"
      ? context.json(answer.value, 201)
      : context.json(bodyOf(answer), answer.status);
  });

  app.openapi(tryDownloadClientRoute, async (context) => {
    const body = withOfferedProtocol(context.req.valid("json"), await offeredClients());

    if (body === null) {
      return context.json(NO_SUCH_PLUGIN_CLIENT, 400);
    }

    const answer = await throughRequests(context.req.raw.headers, (client) =>
      client.tryClient(body),
    );

    return answer.kind === "answered"
      ? context.json(answer.value, 200)
      : context.json(bodyOf(answer), answer.status);
  });

  app.openapi(changeDownloadClientRoute, async (context) => {
    const body = withOfferedProtocol(context.req.valid("json"), await offeredClients());

    if (body === null) {
      return context.json(NO_SUCH_PLUGIN_CLIENT, 400);
    }

    const answer = await throughRequests(context.req.raw.headers, (client) =>
      client.changeClient(context.req.valid("param").id, body),
    );

    return answer.kind === "answered"
      ? context.json(answer.value, 200)
      : context.json(bodyOf(answer), answer.status);
  });

  app.openapi(removeDownloadClientRoute, async (context) => {
    const answer = await throughRequests(context.req.raw.headers, (client) =>
      client.removeClient(context.req.valid("param").id),
    );

    return answer.kind === "answered"
      ? context.body(null, 204)
      : context.json(bodyOf(answer), answer.status);
  });

  app.openapi(testDownloadClientRoute, async (context) => {
    const answer = await throughRequests(context.req.raw.headers, (client) =>
      client.testClient(context.req.valid("param").id),
    );

    return answer.kind === "answered"
      ? context.json(answer.value, 200)
      : context.json(bodyOf(answer), answer.status);
  });

  app.openapi(tryDownloadClientChangeRoute, async (context) => {
    const body = withOfferedProtocol(context.req.valid("json"), await offeredClients());

    if (body === null) {
      return context.json(NO_SUCH_PLUGIN_CLIENT, 400);
    }

    const answer = await throughRequests(context.req.raw.headers, (client) =>
      client.tryClient(body, context.req.valid("param").id),
    );

    return answer.kind === "answered"
      ? context.json(answer.value, 200)
      : context.json(bodyOf(answer), answer.status);
  });

  app.openapi(readDownloadQueueRoute, async (context) => {
    const answer = await throughRequests(context.req.raw.headers, (client) => client.downloads());

    return answer.kind === "answered"
      ? context.json(answer.value, 200)
      : context.json(bodyOf(answer), answer.status);
  });

  app.openapi(sendReleaseRoute, async (context) => {
    const sending = context.req.valid("json");
    const fileable = (await library.list(asTheServer)).filter(
      (entry) => entry.kind === sending.libraryKind,
    );
    const into =
      sending.libraryId === undefined
        ? fileable[0]
        : fileable.find((entry) => entry.id === sending.libraryId);
    const answer = await throughRequests(context.req.raw.headers, (client) =>
      client.sendRelease({
        ...sending,
        library: into === undefined ? null : { id: into.id, path: into.path },
      }),
    );

    return answer.kind === "answered"
      ? context.json(answer.value, 201)
      : context.json(bodyOf(answer), answer.status);
  });

  app.openapi(fileQueuedDownloadRoute, async (context) => {
    const { libraryId } = context.req.valid("json");
    const into =
      libraryId === undefined
        ? null
        : (await library.list(asTheServer)).find((entry) => entry.id === libraryId);
    const answer = await throughRequests(context.req.raw.headers, (client) =>
      into === undefined
        ? Promise.resolve({
            kind: "refused" as const,
            status: 400 as const,
            refusal: refuse("error.common.noSuchLibrary"),
          })
        : client.fileDownload(
            context.req.valid("param").id,
            into === null ? null : { id: into.id, path: into.path },
          ),
    );

    return answer.kind === "answered"
      ? context.json(answer.value, 200)
      : context.json(bodyOf(answer), answer.status);
  });

  app.openapi(pauseQueuedDownloadRoute, async (context) => {
    const answer = await throughRequests(context.req.raw.headers, (client) =>
      client.pauseDownload(context.req.valid("param").id),
    );

    return answer.kind === "answered"
      ? context.json(answer.value, 200)
      : context.json(bodyOf(answer), answer.status);
  });

  app.openapi(resumeQueuedDownloadRoute, async (context) => {
    const answer = await throughRequests(context.req.raw.headers, (client) =>
      client.resumeDownload(context.req.valid("param").id),
    );

    return answer.kind === "answered"
      ? context.json(answer.value, 200)
      : context.json(bodyOf(answer), answer.status);
  });

  app.openapi(removeQueuedDownloadRoute, async (context) => {
    const answer = await throughRequests(context.req.raw.headers, (client) =>
      client.removeDownload(
        context.req.valid("param").id,
        context.req.valid("query").deleteData === "true",
      ),
    );

    return answer.kind === "answered"
      ? context.body(null, 204)
      : context.json(bodyOf(answer), answer.status);
  });

  app.openapi(listIndexersRoute, async (context) => {
    const client = await reachRequests(context.req.raw.headers);

    if (client === "refused") {
      return context.json(NOT_YOURS, 403);
    }

    if (client === "off") {
      return context.json(REQUESTING_OFF, 404);
    }

    const answer = await client.listIndexers();

    return answer.kind === "answered"
      ? context.json(answer.value, 200)
      : context.json(answer.kind === "silent" ? refuseWith(answer.reason) : answer.refusal, 502);
  });

  app.openapi(addIndexerRoute, async (context) => {
    const client = await reachRequests(context.req.raw.headers);

    if (client === "refused") {
      return context.json(NOT_YOURS, 403);
    }

    if (client === "off") {
      return context.json(REQUESTING_OFF, 404);
    }

    const answer = await client.addIndexer(context.req.valid("json"));

    if (answer.kind === "silent") {
      return context.json(refuseWith(answer.reason), 502);
    }

    if (answer.kind === "refused") {
      return context.json(answer.refusal, 400);
    }

    await recheckRequests();

    return context.json(answer.value, 201);
  });

  app.openapi(tryIndexerRoute, async (context) => {
    const client = await reachRequests(context.req.raw.headers);

    if (client === "refused") {
      return context.json(NOT_YOURS, 403);
    }

    if (client === "off") {
      return context.json(REQUESTING_OFF, 404);
    }

    const answer = await client.tryIndexer(context.req.valid("json"));

    if (answer.kind === "silent") {
      return context.json(refuseWith(answer.reason), 502);
    }

    return answer.kind === "refused"
      ? context.json(answer.refusal, 400)
      : context.json(answer.value, 200);
  });

  app.openapi(changeIndexerRoute, async (context) => {
    const client = await reachRequests(context.req.raw.headers);

    if (client === "refused") {
      return context.json(NOT_YOURS, 403);
    }

    if (client === "off") {
      return context.json(REQUESTING_OFF, 404);
    }

    const answer = await client.changeIndexer(
      context.req.valid("param").id,
      context.req.valid("json"),
    );

    if (answer.kind === "silent") {
      return context.json(refuseWith(answer.reason), 502);
    }

    if (answer.kind === "refused") {
      return answer.status === 404
        ? context.json(answer.refusal, 404)
        : context.json(answer.refusal, 400);
    }

    await recheckRequests();

    return context.json(answer.value, 200);
  });

  app.openapi(removeIndexerRoute, async (context) => {
    const client = await reachRequests(context.req.raw.headers);

    if (client === "refused") {
      return context.json(NOT_YOURS, 403);
    }

    if (client === "off") {
      return context.json(REQUESTING_OFF, 404);
    }

    const answer = await client.removeIndexer(context.req.valid("param").id);

    if (answer.kind === "silent") {
      return context.json(refuseWith(answer.reason), 502);
    }

    if (answer.kind === "refused") {
      return context.json(answer.refusal, 404);
    }

    await recheckRequests();

    return context.body(null, 204);
  });

  app.openapi(testIndexerRoute, async (context) => {
    const client = await reachRequests(context.req.raw.headers);

    if (client === "refused") {
      return context.json(NOT_YOURS, 403);
    }

    if (client === "off") {
      return context.json(REQUESTING_OFF, 404);
    }

    const answer = await client.testIndexer(context.req.valid("param").id);

    if (answer.kind === "silent") {
      return context.json(refuseWith(answer.reason), 502);
    }

    if (answer.kind === "refused") {
      return context.json(answer.refusal, 404);
    }

    await recheckRequests();

    return context.json(answer.value, 200);
  });

  app.openapi(tryIndexerChangeRoute, async (context) => {
    const client = await reachRequests(context.req.raw.headers);

    if (client === "refused") {
      return context.json(NOT_YOURS, 403);
    }

    if (client === "off") {
      return context.json(REQUESTING_OFF, 404);
    }

    const answer = await client.tryIndexer(
      context.req.valid("json"),
      context.req.valid("param").id,
    );

    if (answer.kind === "silent") {
      return context.json(refuseWith(answer.reason), 502);
    }

    return answer.kind === "refused"
      ? context.json(answer.refusal, 400)
      : context.json(answer.value, 200);
  });

  app.openapi(listDefinitionsRoute, async (context) => {
    const client = await reachRequests(context.req.raw.headers);

    if (client === "refused") {
      return context.json(NOT_YOURS, 403);
    }

    if (client === "off") {
      return context.json(REQUESTING_OFF, 404);
    }

    const answer = await client.catalogue();

    return answer.kind === "answered"
      ? context.json(answer.value, 200)
      : context.json(answer.kind === "silent" ? refuseWith(answer.reason) : answer.refusal, 502);
  });

  app.openapi(refreshDefinitionsRoute, async (context) => {
    const client = await reachRequests(context.req.raw.headers);

    if (client === "refused") {
      return context.json(NOT_YOURS, 403);
    }

    if (client === "off") {
      return context.json(REQUESTING_OFF, 404);
    }

    const answer = await client.refreshCatalogue();

    return answer.kind === "answered"
      ? context.json(answer.value, 200)
      : context.json(answer.kind === "silent" ? refuseWith(answer.reason) : answer.refusal, 502);
  });

  app.openapi(readDefinitionRoute, async (context) => {
    const client = await reachRequests(context.req.raw.headers);

    if (client === "refused") {
      return context.json(NOT_YOURS, 403);
    }

    if (client === "off") {
      return context.json(REQUESTING_OFF, 404);
    }

    const answer = await client.definition(context.req.valid("param").id);

    if (answer.kind === "silent") {
      return context.json(refuseWith(answer.reason), 502);
    }

    return answer.kind === "refused"
      ? context.json(answer.refusal, 404)
      : context.json(answer.value, 200);
  });

  app.post("/api/admin/requests/indexers/:id/download", async (context) => {
    const client = await reachRequests(context.req.raw.headers);

    if (client === "refused") {
      return context.json(NOT_YOURS, 403);
    }

    if (client === "off") {
      return context.json(REQUESTING_OFF, 404);
    }

    const asked = ReleaseDownloadRequestSchema.safeParse(
      await context.req.json().catch(() => null),
    );

    if (!asked.success) {
      return context.json(refuse("error.common.sayWhichReleaseToFetch"), 400);
    }

    const answer = await client.download(context.req.param("id"), asked.data.url);

    if (answer.kind === "silent") {
      return context.json(refuseWith(answer.reason), 502);
    }

    if (answer.kind === "refused") {
      return context.json(answer.refusal, answer.status);
    }

    if (answer.value.kind === "magnet") {
      return context.json({ magnet: answer.value.url }, 200);
    }

    const isNzb = answer.value.contentType.includes("nzb");

    return context.body(answer.value.bytes.slice(), 200, {
      "content-type": answer.value.contentType,
      "content-disposition": `attachment; filename="release.${isNzb ? "nzb" : "torrent"}"`,
    });
  });

  app.openapi(searchReleasesRoute, async (context) => {
    const client = await reachRequests(context.req.raw.headers);

    if (client === "refused") {
      return context.json(NOT_YOURS, 403);
    }

    if (client === "off") {
      return context.json(REQUESTING_OFF, 404);
    }

    const answer = await client.search(context.req.valid("json"));

    if (answer.kind === "silent") {
      return context.json(refuseWith(answer.reason), 502);
    }

    return answer.kind === "refused"
      ? context.json(answer.refusal, 400)
      : context.json(answer.value, 200);
  });
};

export { serveRequests };
