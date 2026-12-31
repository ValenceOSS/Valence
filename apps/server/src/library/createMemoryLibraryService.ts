import { arrKindOf } from "@ValenceContracts/functions/arrKindOf";
import { holdsSearch } from "@ValenceCore/functions/holdsSearch";
import { nearestNames } from "@ValenceCore/functions/nearestNames";
import { holdsWords } from "@ValenceCore/functions/holdsWords";
import { mayBecomeKind } from "@ValenceContracts/functions/mayBecomeKind";
import { searchRankOf } from "@ValenceCore/functions/searchRankOf";
import { randomUUID } from "node:crypto";
import { groupIntoShows, buildShowDetail } from "@ValenceServer/library/groupIntoShows";
import { audioTracksWanted } from "@ValenceServer/library/audioTracksWanted";
import { audioFacetsOf } from "@ValenceServer/library/audioFacetsOf";
import type {
  Library,
  MediaDetail,
  MediaSummary,
  PreviewMoment,
} from "@ValenceContracts/schemas/Library";
import type {
  LibraryService,
  ListItemsOptions,
  PreviewMomentOutcome,
} from "@ValenceServer/library/LibraryService";
import type { Person } from "@ValenceContracts/schemas/Person";
import type { LeftOut } from "@ValenceContracts/schemas/LeftOut";
import { isUnderAny } from "@ValenceServer/library/isUnderAny";
import type { Viewer } from "@ValenceServer/visibility/Viewer";
import { isKeptOnHome } from "@ValenceServer/home/isKeptOnHome";
import { LIBRARY_PARTS_BY_KIND } from "@ValenceContracts/schemas/LibraryPart";

/**
 * Cuts everything held about an item down to what a browser needs to draw it. Written once and used
 * by both the listing and the grouping into shows, so a programme cannot come to different
 * conclusions about an episode than a rail does.
 *
 * @param item - Everything known about the item.
 * @returns The summary a page is sent.
 */
const toSummary = (item: MediaDetail): MediaSummary => ({
  id: item.id,
  libraryId: item.libraryId,
  title: item.title,
  year: item.year ?? null,
  durationSeconds: item.durationSeconds,
  width: item.width,
  height: item.height,
  videoCodec: item.videoCodec,
  videoRange: item.videoRange,
  addedAt: item.addedAt,
  sizeBytes: item.sizeBytes ?? null,
  hasPoster: item.metadata.hasPoster,
  hasBackdrop: item.metadata.hasBackdrop,
  hasLogo: false,
  seriesId: null,
  parentId: item.parentId ?? null,
  extraKind: item.extraKind ?? null,
  versionLabel: item.versionLabel ?? null,
  rating: item.metadata.rating ?? null,
  seriesTitle: item.metadata.seriesTitle ?? null,
  seasonNumber: item.metadata.seasonNumber ?? null,
  episodeNumber: item.metadata.episodeNumber ?? null,
  episodeNumberEnd: item.metadata.episodeNumberEnd ?? null,
  genres: item.metadata.genres ?? null,
  releaseDate: item.metadata.releaseDate ?? null,
});

/**
 * An item as a listing sends it: its summary, with its overview, tagline and certification where the
 * listing asked for them.
 *
 * @param item - Everything held about it.
 * @param options - What the listing asked for.
 * @returns The summary.
 */
const summaryAsAsked = (item: MediaDetail, options: ListItemsOptions): MediaSummary =>
  options.withDetails === true
    ? {
        ...toSummary(item),
        overview: item.metadata.overview ?? null,
        tagline: item.metadata.tagline ?? null,
        certification: item.metadata.certification ?? null,
      }
    : toSummary(item);

type HiddenRow = {
  profileId: string;
  mediaItemId?: string;
  seriesId?: string;
  libraryId?: string;
};

type MemoryState = {
  libraries: Library[];
  media: MediaDetail[];
  leftOut?: LeftOut[];
  series?: { id: string; title: string }[];
  starsFor?: (mediaId: string) => number | null;
  people?: Record<number, Person>;
  hidden?: HiddenRow[];
  blocked?: { accountId: string; libraryId: string }[];
  ceilings?: {
    accountId: string;
    libraryId: string;
    maximumAge: number;
    allowsUnrated: boolean;
  }[];
  exceptions?: {
    accountId: string;
    mediaItemId?: string;
    seriesId?: string;
    effect: "allow" | "deny";
  }[];
  ageOf?: (mediaId: string) => number | null;
  previewMoments?: Map<string, PreviewMoment>;
};

/**
 * Whether an item sits within the age an account is allowed, in the order the database version asks
 * it: a deny beats everything, an allow beats the ceiling, and otherwise the ceiling for the
 * library it is in decides — with something nobody certificated refused unless unrated things are
 * allowed.
 *
 * Kept in step with that version for the reason the search is: a twin that decided this differently
 * would let every test of the HTTP surface pass while describing a server that shows a child things
 * it should not.
 *
 * @param state - What this service is holding.
 * @param accountId - Whose ceiling to apply.
 * @param item - The item, its programme and its library.
 * @returns Whether it is within the ceiling.
 */
const withinCeiling = (
  state: MemoryState,
  accountId: string,
  item: { id: string; seriesId: string | null; libraryId: string },
): boolean => {
  const named = (effect: "allow" | "deny") =>
    (state.exceptions ?? []).some(
      (one) =>
        one.accountId === accountId &&
        one.effect === effect &&
        ((one.mediaItemId !== undefined && one.mediaItemId === item.id) ||
          (one.seriesId !== undefined && item.seriesId !== null && one.seriesId === item.seriesId)),
    );

  if (named("deny")) {
    return false;
  }

  if (named("allow")) {
    return true;
  }

  const ceiling = (state.ceilings ?? []).find(
    (one) => one.accountId === accountId && one.libraryId === item.libraryId,
  );

  if (ceiling === undefined) {
    return true;
  }

  const age = state.ageOf?.(item.id) ?? null;

  return age === null ? ceiling.allowsUnrated : age <= ceiling.maximumAge;
};

/**
 * Whether this viewer's account was refused the library something sits in.
 *
 * Kept in step with the condition the database version builds, for the reason the search above is:
 * a memory service that decided visibility differently would let every test of the HTTP surface
 * pass while describing a server that does not exist.
 *
 * @param state - What this service is holding.
 * @param viewer - Who is asking.
 * @param libraryId - The library the thing is in.
 * @returns Whether the account may reach it.
 */
const reaches = (state: MemoryState, viewer: Viewer, libraryId: string): boolean => {
  if (viewer.kind !== "account" || viewer.isAdministrator) {
    return true;
  }

  return !blocks(state, viewer.accountId, libraryId);
};

/**
 * Whether an account may reach one particular item: the library it is in, and the age it carries.
 *
 * @param state - What this service is holding.
 * @param viewer - Who is asking.
 * @param item - The item, its programme and its library.
 * @returns Whether to let them have it.
 */
const reachesItem = (
  state: MemoryState,
  viewer: Viewer,
  item: { id: string; seriesId: string | null; libraryId: string },
): boolean => {
  if (viewer.kind !== "account" || viewer.isAdministrator) {
    return true;
  }

  return (
    !blocks(state, viewer.accountId, item.libraryId) && withinCeiling(state, viewer.accountId, item)
  );
};

/**
 * Whether an account was refused a library outright, before any question of who is an
 * administrator.
 *
 * @param state - What this service is holding.
 * @param accountId - Whose account.
 * @param libraryId - The library.
 * @returns Whether a refusal was recorded.
 */
const blocks = (state: MemoryState, accountId: string, libraryId: string): boolean =>
  (state.blocked ?? []).some((row) => row.accountId === accountId && row.libraryId === libraryId);

/**
 * Whether the person watching has hidden something, by itself, by its programme, or by its library.
 *
 * @param state - What this service is holding.
 * @param viewer - Who is asking.
 * @param what - The item's own identifier, its programme's, and its library's.
 * @returns Whether they hid it.
 */
const hides = (
  state: MemoryState,
  viewer: Viewer,
  what: { id: string; seriesId: string | null; libraryId: string },
): boolean => {
  if (viewer.kind !== "account" || viewer.profileId === null) {
    return false;
  }

  const { profileId } = viewer;

  return (state.hidden ?? []).some(
    (row) =>
      row.profileId === profileId &&
      ((row.mediaItemId !== undefined && row.mediaItemId === what.id) ||
        (row.seriesId !== undefined && what.seriesId !== null && row.seriesId === what.seriesId) ||
        (row.libraryId !== undefined && row.libraryId === what.libraryId)),
  );
};

/**
 * Whether an item should be shown to a viewer at all: reachable by their account, and not hidden by
 * them.
 *
 * @param state - What this service is holding.
 * @param viewer - Who is asking.
 * @param item - The item.
 * @returns Whether to show it.
 */
const visible = (state: MemoryState, viewer: Viewer, item: MediaDetail): boolean =>
  !(viewer.kind === "account" && (viewer.lockedLibraries ?? []).includes(item.libraryId)) &&
  reachesItem(state, viewer, {
    id: item.id,
    seriesId: seriesIdOf(state, item),
    libraryId: item.libraryId,
  }) &&
  !hides(state, viewer, {
    id: item.id,
    seriesId: seriesIdOf(state, item),
    libraryId: item.libraryId,
  });

/**
 * Which programme an item belongs to, matched by title the way the memory state records it.
 *
 * @param state - What this service is holding.
 * @param item - The item.
 * @returns The programme's identifier, or nothing where it is a film.
 */
const seriesIdOf = (state: MemoryState, item: MediaDetail): string | null => {
  const title = item.metadata.seriesTitle ?? null;

  if (title === null) {
    return null;
  }

  return (state.series ?? []).find((entry) => entry.title === title)?.id ?? null;
};

/**
 * Whether an item answers a search by its name, or its show's for an episode, by an episode's own
 * title or by its cast, in step with the database version.
 *
 * @param item - The item being tested.
 * @param search - What was typed.
 * @param isListedAsShow - Whether an episode is listed as its show.
 * @returns Whether it does.
 */
const matchesSearch = (item: MediaDetail, search: string, isListedAsShow: boolean): boolean =>
  holdsSearch(item.metadata.seriesTitle ?? item.title, search) ||
  holdsWords(item.title, search, isListedAsShow ? "whole" : "started") ||
  (item.metadata.cast ?? []).some((member) => holdsWords(member.name, search, "whole"));

/**
 * Whether an item's description or tagline holds what was typed, which a search falls back to where
 * nothing answers it otherwise.
 *
 * @param item - The item being tested.
 * @param search - What was typed.
 * @returns Whether it does.
 */
const describesSearch = (item: MediaDetail, search: string): boolean =>
  [item.metadata.overview, item.metadata.tagline].some((said) =>
    holdsWords(said ?? "", search, "whole"),
  );

/**
 * Tells whether an item holds a track of the audio asked for, in step with the database version.
 *
 * @param item - The item being tested.
 * @param options - The filters asked for.
 * @returns Whether it holds one, or true where no audio was asked for.
 */
const holdsAudioWanted = (item: MediaDetail, options: ListItemsOptions): boolean => {
  const wanted = audioTracksWanted(options.audio ?? { languages: [], codecs: [], channels: [] });

  return (
    wanted.length === 0 ||
    item.audioStreams.some((stream) =>
      wanted.some(
        (track) =>
          (track.language === undefined || stream.language === track.language) &&
          (track.codec === undefined || stream.codec === track.codec) &&
          (track.isAtmos === undefined || stream.isAtmos) &&
          (track.channels === undefined || stream.channels === track.channels),
      ),
    )
  );
};

/**
 * Decides whether an item survives the narrowing filters, in step with the database version for the
 * same reason the search is. An item with no year or no rating fails a filter asking about one
 * rather than passing it: asking for at least seven is not asking to also be shown everything
 * nobody has scored. No item here carries the catalogue's keywords, so asking for an occasion keeps
 * nothing.
 *
 * @param item - The item being tested.
 * @param options - The filters asked for.
 * @returns Whether the item survives them all.
 */
const matchesFilters = (item: MediaDetail, options: ListItemsOptions): boolean => {
  const year = item.year ?? null;
  const rating = item.metadata.rating ?? null;

  return (
    (options.genres === undefined ||
      options.genres.length === 0 ||
      options.genres.some((one) => (item.metadata.genres ?? []).includes(one))) &&
    (options.decades === undefined ||
      options.decades.length === 0 ||
      (year !== null && options.decades.some((decade) => year >= decade && year < decade + 10))) &&
    (options.occasions === undefined || options.occasions.length === 0) &&
    holdsAudioWanted(item, options) &&
    (options.yearFrom === undefined || (year !== null && year >= options.yearFrom)) &&
    (options.yearTo === undefined || (year !== null && year <= options.yearTo)) &&
    (options.minRating === undefined || (rating !== null && rating >= options.minRating))
  );
};

/**
 * The items of some libraries that survive what was asked for, in the order asked for, before any
 * paging.
 *
 * @param state - The libraries and items held.
 * @param viewer - Who is asking.
 * @param libraryIds - The libraries to read, each already known to be within the viewer's reach.
 * @param options - What was asked for.
 * @returns The matching items.
 */
const itemsIn = (
  state: MemoryState,
  viewer: Viewer,
  libraryIds: readonly string[],
  options: ListItemsOptions,
): MediaDetail[] => {
  const search = options.search ?? "";

  const asked = state.media
    .filter((item) => libraryIds.includes(item.libraryId))
    .filter((item) => visible(state, viewer, item))
    .filter(
      (item) =>
        options.kind === undefined ||
        (options.kind === "shows"
          ? (item.metadata.seriesTitle ?? null) !== null
          : (item.metadata.seriesTitle ?? null) === null),
    )
    .filter(
      (item) => options.genre === undefined || (item.metadata.genres ?? []).includes(options.genre),
    )
    .filter((item) => matchesFilters(item, options))
    .filter((item) =>
      isKeptOnHome(
        { libraryId: item.libraryId, genres: item.metadata.genres ?? null },
        options.homeLeavesOut,
      ),
    )
    .filter((item) =>
      options.ids === undefined
        ? (item.extraKind ?? null) === null &&
          (options.withVersions === true || (item.parentId ?? null) === null)
        : options.ids.includes(item.id),
    )
    .filter(
      (item) =>
        options.minYourStars === undefined ||
        (state.starsFor?.(item.id) ?? 0) >= options.minYourStars,
    );
  const nearest = new Set(
    nearestNames(
      [...new Set(asked.map((item) => item.metadata.seriesTitle ?? item.title))],
      search,
    ),
  );
  const isNear = (item: MediaDetail): boolean =>
    nearest.has(item.metadata.seriesTitle ?? item.title);
  const isAnswered = asked.some((item) => matchesSearch(item, search, options.showsOnce === true));
  const answers = (item: MediaDetail): boolean =>
    isAnswered
      ? matchesSearch(item, search, options.showsOnce === true)
      : isNear(item) || describesSearch(item, search);
  const matching = asked
    .filter((item) => search === "" || answers(item))
    .sort((left, right) => {
      if (search !== "") {
        if (!isAnswered && isNear(left) !== isNear(right)) {
          return isNear(left) ? -1 : 1;
        }

        const ranked =
          searchRankOf([left.metadata.seriesTitle ?? left.title], search) -
          searchRankOf([right.metadata.seriesTitle ?? right.title], search);

        if (ranked !== 0) {
          return ranked;
        }

        const rated = (right.metadata.rating ?? -1) - (left.metadata.rating ?? -1);

        return rated === 0 ? left.title.localeCompare(right.title) : rated;
      }

      if (options.order === "yourRating") {
        const given = (state.starsFor?.(right.id) ?? 0) - (state.starsFor?.(left.id) ?? 0);

        return given === 0 ? left.title.localeCompare(right.title) : given;
      }

      if (options.order === "rated") {
        const rated = (right.metadata.rating ?? -1) - (left.metadata.rating ?? -1);

        return rated === 0 ? left.title.localeCompare(right.title) : rated;
      }

      return options.order === "newest"
        ? right.addedAt.localeCompare(left.addedAt)
        : left.title.localeCompare(right.title);
    });

  if (options.showsOnce !== true) {
    return matching;
  }

  const shown = new Set<string>();

  return matching.filter((item) => {
    const show = item.metadata.seriesTitle ?? item.id;
    const isFirst = !shown.has(show);

    shown.add(show);

    return isFirst;
  });
};

/**
 * Whether a library is offered to a viewer at all: not refused to their account and not hidden by
 * the profile acting for it.
 *
 * @param state - What the service is holding.
 * @param viewer - Who is asking.
 * @param libraryId - The library.
 * @returns Whether they are offered it.
 */
const isOffered = (state: MemoryState, viewer: Viewer, libraryId: string): boolean =>
  reaches(state, viewer, libraryId) &&
  (viewer.kind !== "account" ||
    viewer.profileId === null ||
    !(state.hidden ?? []).some(
      (row) => row.profileId === viewer.profileId && row.libraryId === libraryId,
    ));

/**
 * A library held in memory, so the HTTP surface can be exercised without Postgres. Models the
 * behaviour the routes depend on — searching, filtering, paging, missing identifiers — in step with
 * the database version, since a test passing against different behaviour describes a server that
 * does not exist.
 *
 * @param state - Any libraries and items to start with.
 * @returns The library service, and the state behind it.
 */
const createMemoryLibraryService = (
  state: MemoryState = { libraries: [], media: [] },
): LibraryService & { state: MemoryState } => ({
  state,

  list: (viewer) =>
    Promise.resolve(
      state.libraries
        .filter((entry) => isOffered(state, viewer, entry.id))
        .map((entry) => ({
          ...entry,
          itemCount: state.media.filter((item) => item.libraryId === entry.id).length,
        })),
    ),

  create: (input) => {
    const created: Library = {
      id: randomUUID(),
      name: input.name,
      kind: input.kind,
      flavour: input.flavour ?? null,
      path: input.path,
      itemCount: 0,
      lastScannedAt: null,
      defaultAudioLanguage: null,
      filesAtOnce: null,
      takesRequests: true,
      requestProfileId: null,
      requestPath: null,
      keepsShowsTogether: true,
      metadataLanguage: null,
      usesOriginalTitle: false,
      coverShape: "square",
      higherProfileAsks: "ask",
      fulfilment: null,
    };

    state.libraries.push(created);

    return Promise.resolve(created);
  },

  update: (libraryId, input) => {
    const found = state.libraries.find((entry) => entry.id === libraryId);

    if (found === undefined) {
      return Promise.resolve(null);
    }

    found.defaultAudioLanguage = input.defaultAudioLanguage;

    if (
      input.kind !== undefined &&
      input.kind !== found.kind &&
      mayBecomeKind(found.kind, input.kind)
    ) {
      found.fulfilment =
        input.kind === "anime" || arrKindOf(input.kind) !== arrKindOf(found.kind)
          ? null
          : found.fulfilment;
      found.kind = input.kind;
      found.flavour = null;
    }

    if (input.flavour !== undefined) {
      found.flavour = input.flavour;
    }

    if (input.takesRequests !== undefined) {
      found.takesRequests = input.takesRequests;
    }

    if (input.requestProfileId !== undefined) {
      found.requestProfileId = input.requestProfileId;
    }

    if (input.requestPath !== undefined) {
      found.requestPath = input.requestPath;
    }

    if (input.metadataLanguage !== undefined) {
      found.metadataLanguage = input.metadataLanguage;
    }

    if (input.usesOriginalTitle !== undefined) {
      found.usesOriginalTitle = input.usesOriginalTitle;
    }

    if (input.writesNfo !== undefined) {
      found.writesNfo = input.writesNfo;
    }

    if (input.looksUpArtwork !== undefined) {
      found.looksUpArtwork = input.looksUpArtwork;
    }

    if (input.splitsArtistsOn !== undefined) {
      found.splitsArtistsOn = input.splitsArtistsOn;
    }

    if (input.measuresLoudness !== undefined) {
      found.measuresLoudness = input.measuresLoudness;
    }

    if (input.coverShape !== undefined) {
      found.coverShape = input.coverShape;
    }

    if (input.keepsShowsTogether !== undefined) {
      found.keepsShowsTogether = input.keepsShowsTogether;
    }

    if (input.higherProfileAsks !== undefined) {
      found.higherProfileAsks = input.higherProfileAsks;
    }

    if (input.fulfilment !== undefined) {
      found.fulfilment = input.fulfilment;
    }

    if (input.filesAtOnce !== undefined) {
      found.filesAtOnce = input.filesAtOnce;
    }

    return Promise.resolve(found);
  },

  listFacets: (viewer) => {
    const seen = state.media.filter((item) => visible(state, viewer, item));

    return Promise.resolve({
      genres: [...new Set(seen.flatMap((item) => item.metadata.genres ?? []))].sort((one, other) =>
        one.localeCompare(other),
      ),
      decades: [
        ...new Set(
          seen
            .map((item) => item.year ?? null)
            .filter((year) => year !== null)
            .map((year) => Math.floor(year / 10) * 10),
        ),
      ].sort((one, other) => other - one),
      maxRating: seen.reduce((best, item) => Math.max(best, item.metadata.rating ?? 0), 0),
      ...audioFacetsOf(
        seen.flatMap((item) =>
          item.audioStreams.map((stream) => ({
            language: stream.language ?? null,
            codec: stream.codec,
            channels: stream.channels,
            isAtmos: stream.isAtmos,
          })),
        ),
      ),
      occasions: [],
    });
  },

  refusedLibraries: (accountId) =>
    Promise.resolve(
      (state.blocked ?? [])
        .filter((row) => row.accountId === accountId)
        .map((row) => row.libraryId),
    ),

  allowLibrary: (accountId, libraryId) => {
    state.blocked = (state.blocked ?? []).filter(
      (row) => !(row.accountId === accountId && row.libraryId === libraryId),
    );

    return Promise.resolve();
  },

  refuseLibrary: (accountId, libraryId) => {
    const held = state.blocked ?? [];

    if (!held.some((row) => row.accountId === accountId && row.libraryId === libraryId)) {
      state.blocked = [...held, { accountId, libraryId }];
    }

    return Promise.resolve();
  },

  ceilingsFor: (accountId) =>
    Promise.resolve(
      (state.ceilings ?? [])
        .filter((one) => one.accountId === accountId)
        .map(({ libraryId, maximumAge, allowsUnrated }) => ({
          libraryId,
          maximumAge,
          allowsUnrated,
        })),
    ),

  setCeiling: (accountId, ceiling) => {
    state.ceilings = [
      ...(state.ceilings ?? []).filter(
        (one) => !(one.accountId === accountId && one.libraryId === ceiling.libraryId),
      ),
      { accountId, ...ceiling },
    ];

    return Promise.resolve();
  },

  clearCeiling: (accountId, libraryId) => {
    state.ceilings = (state.ceilings ?? []).filter(
      (one) => !(one.accountId === accountId && one.libraryId === libraryId),
    );

    return Promise.resolve();
  },

  exceptionsFor: (accountId) =>
    Promise.resolve(
      (state.exceptions ?? [])
        .filter((one) => one.accountId === accountId)
        .flatMap((one) => {
          const subjectId = one.mediaItemId ?? one.seriesId;

          if (subjectId === undefined) {
            return [];
          }

          return [
            {
              kind: one.mediaItemId === undefined ? ("series" as const) : ("item" as const),
              subjectId,
              title:
                state.media.find((item) => item.id === subjectId)?.title ??
                (state.series ?? []).find((entry) => entry.id === subjectId)?.title ??
                subjectId,
              effect: one.effect,
              artworkMediaId:
                one.mediaItemId === undefined
                  ? (state.media.find((item) => seriesIdOf(state, item) === subjectId)?.id ?? null)
                  : subjectId,
            },
          ];
        }),
    ),

  setException: (accountId, subject, effect) => {
    const exists =
      subject.kind === "item"
        ? state.media.some((item) => item.id === subject.subjectId)
        : (state.series ?? []).some((entry) => entry.id === subject.subjectId);

    if (!exists) {
      return Promise.resolve(false);
    }

    state.exceptions = [
      ...(state.exceptions ?? []).filter(
        (one) =>
          !(
            one.accountId === accountId &&
            (subject.kind === "item" ? one.mediaItemId : one.seriesId) === subject.subjectId
          ),
      ),
      {
        accountId,
        ...(subject.kind === "item"
          ? { mediaItemId: subject.subjectId }
          : { seriesId: subject.subjectId }),
        effect,
      },
    ];

    return Promise.resolve(true);
  },

  exceptionsOn: (subject) =>
    Promise.resolve(
      (state.exceptions ?? [])
        .filter(
          (one) => (subject.kind === "item" ? one.mediaItemId : one.seriesId) === subject.subjectId,
        )
        .map((one) => ({ accountId: one.accountId, effect: one.effect })),
    ),

  clearException: (accountId, subject) => {
    const before = (state.exceptions ?? []).length;

    state.exceptions = (state.exceptions ?? []).filter(
      (one) =>
        !(
          one.accountId === accountId &&
          (subject.kind === "item" ? one.mediaItemId : one.seriesId) === subject.subjectId
        ),
    );

    return Promise.resolve((state.exceptions ?? []).length < before);
  },

  isLibraryOutOfReach: (accountId, libraryId) =>
    Promise.resolve(blocks(state, accountId, libraryId)),

  isLibraryOutOfView: (viewer, libraryId) =>
    Promise.resolve(
      !state.libraries.some(
        (entry) => entry.id === libraryId && isOffered(state, viewer, entry.id),
      ),
    ),

  isOutOfReach: (viewer, mediaId) => {
    if (viewer.kind !== "account" || viewer.isAdministrator) {
      return Promise.resolve(false);
    }

    const { accountId } = viewer;
    const found = state.media.find((item) => item.id === mediaId);

    if (found === undefined) {
      return Promise.resolve(false);
    }

    const where = {
      id: found.id,
      seriesId: seriesIdOf(state, found),
      libraryId: found.libraryId,
    };

    return Promise.resolve(
      blocks(state, accountId, found.libraryId) || !withinCeiling(state, accountId, where),
    );
  },

  isSeriesOutOfReach: (viewer, seriesId) => {
    if (viewer.kind !== "account" || viewer.isAdministrator) {
      return Promise.resolve(false);
    }

    const { accountId } = viewer;
    const episodes = state.media.filter((item) => seriesIdOf(state, item) === seriesId);

    return Promise.resolve(
      episodes.length > 0 &&
        episodes.every(
          (item) =>
            blocks(state, accountId, item.libraryId) ||
            !withinCeiling(state, accountId, {
              id: item.id,
              seriesId,
              libraryId: item.libraryId,
            }),
        ),
    );
  },

  listItems: (viewer, libraryId, options) => {
    const found = state.libraries.find((entry) => entry.id === libraryId);

    if (found === undefined || !reaches(state, viewer, found.id)) {
      return Promise.resolve(null);
    }

    const matching = itemsIn(state, viewer, [libraryId], options);
    const items = matching
      .slice(options.offset, options.offset + options.limit)
      .map((item) => summaryAsAsked(item, options));

    return Promise.resolve({ items, total: matching.length });
  },

  listItemsAcross: (viewer, libraryIds, options) => {
    const reached = state.libraries
      .filter((entry) => libraryIds.includes(entry.id) && reaches(state, viewer, entry.id))
      .map((entry) => entry.id);
    const matching = itemsIn(state, viewer, reached, options);
    const items = matching
      .slice(options.offset, options.offset + options.limit)
      .map((item) => summaryAsAsked(item, options));

    return Promise.resolve({ items, total: matching.length });
  },

  getMedia: (id) => {
    const found = state.media.find((item) => item.id === id) ?? null;

    return Promise.resolve(
      found === null
        ? null
        : {
            ...found,
            previewMoment: state.previewMoments?.get(id) ?? null,
            extras: state.media
              .filter((item) => item.parentId === id && (item.extraKind ?? null) !== null)
              .map(toSummary),
            versions: state.media
              .filter((item) => item.parentId === id && (item.extraKind ?? null) === null)
              .map(toSummary),
          },
    );
  },

  getSeries: (seriesId) =>
    Promise.resolve((state.series ?? []).find((entry) => entry.id === seriesId) ?? null),

  seriesOf: (mediaId) => {
    const item = state.media.find((one) => one.id === mediaId);

    return Promise.resolve(item === undefined ? null : toSummary(item).seriesId);
  },

  itemsForShare: (scope) =>
    Promise.resolve(
      state.media
        .filter((item) =>
          scope.kind === "item"
            ? scope.mediaId !== null && item.id === scope.mediaId
            : scope.seriesId !== null && toSummary(item).seriesId === scope.seriesId,
        )
        .map(toSummary),
    ),

  findPeople: (viewer, search, limit) => {
    const found = new Map<number, { name: string; imageUrl: string | null; titles: Set<string> }>();

    for (const item of state.media.filter(
      (one) =>
        visible(state, viewer, one) &&
        (one.extraKind ?? null) === null &&
        (one.parentId ?? null) === null,
    )) {
      for (const member of item.metadata.cast ?? []) {
        if (member.personId === null || !holdsSearch(member.name, search)) {
          continue;
        }

        const held = found.get(member.personId) ?? {
          name: member.name,
          imageUrl: member.imageUrl,
          titles: new Set<string>(),
        };

        held.titles.add(item.metadata.seriesTitle ?? item.id);
        found.set(member.personId, held);
      }
    }

    return Promise.resolve(
      [...found.entries()]
        .map(([personId, held]) => ({
          personId,
          name: held.name,
          imageUrl: held.imageUrl,
          titleCount: held.titles.size,
        }))
        .sort(
          (one, other) => other.titleCount - one.titleCount || one.name.localeCompare(other.name),
        )
        .slice(0, limit),
    );
  },

  findByPerson: (viewer, personId) =>
    Promise.resolve(
      state.media
        .filter((item) => visible(state, viewer, item))
        .filter((item) => (item.metadata.cast ?? []).some((member) => member.personId === personId))
        .map(toSummary)
        .sort((left, right) => left.title.localeCompare(right.title)),
    ),

  readPerson: (personId) => Promise.resolve(state.people?.[personId] ?? null),

  comingUp: () => Promise.resolve([]),
  upNext: () => Promise.resolve([]),
  releaseCalendar: () => Promise.resolve([]),
  airingStills: () => Promise.resolve(new Map()),
  catalogueArtwork: () => Promise.resolve(new Map()),

  listShows: (viewer, libraryId) =>
    Promise.resolve(
      state.libraries.some((entry) => entry.id === libraryId) && reaches(state, viewer, libraryId)
        ? groupIntoShows(
            state.media
              .filter((item) => item.libraryId === libraryId)
              .filter((item) => visible(state, viewer, item))
              .map(toSummary),
          )
        : null,
    ),

  getShow: (viewer, libraryId, showId) => {
    if (
      !state.libraries.some((entry) => entry.id === libraryId) ||
      !reaches(state, viewer, libraryId)
    ) {
      return Promise.resolve(null);
    }

    const mine = state.media
      .filter((item) => item.libraryId === libraryId)
      .filter((item) => visible(state, viewer, item))
      .map(toSummary);

    const detail = buildShowDetail(
      mine.filter((item) => (item.extraKind ?? null) === null),
      showId,
    );

    if (detail === null) {
      return Promise.resolve(null);
    }

    const extras = mine.filter(
      (item) =>
        (item.extraKind ?? null) !== null &&
        (detail.seriesId === null
          ? item.seriesTitle === detail.title
          : item.seriesId === detail.seriesId),
    );

    return Promise.resolve({ ...detail, extras });
  },

  scan: (libraryId, force = false) =>
    Promise.resolve(
      state.libraries.some((entry) => entry.id === libraryId)
        ? { jobId: `job-${libraryId}${force ? "-force" : ""}`, state: "queued" }
        : null,
    ),

  listLeftOut: (libraryId) =>
    Promise.resolve(
      state.libraries.some((entry) => entry.id === libraryId)
        ? (state.leftOut ?? []).filter((one) => one.libraryId === libraryId)
        : null,
    ),

  leaveOut: (libraryId, asked, by) => {
    const found = state.libraries.find((entry) => entry.id === libraryId);

    if (found === undefined) {
      return Promise.resolve({ kind: "noLibrary" } as const);
    }

    if (asked.path === found.path || !isUnderAny(asked.path, [found.path])) {
      return Promise.resolve({ kind: "outside" } as const);
    }

    const held = (state.leftOut ?? []).find(
      (one) => one.libraryId === libraryId && one.path === asked.path,
    );
    const leftOut = held ?? {
      id: randomUUID(),
      libraryId,
      path: asked.path,
      isFolder: !/\.[^/]+$/u.test(asked.path),
      note: asked.note,
      createdAt: new Date().toISOString(),
      createdBy: by,
    };

    if (held === undefined) {
      state.leftOut = [...(state.leftOut ?? []), leftOut];
    }

    return Promise.resolve({ kind: "left", leftOut, jobId: `job-${libraryId}` } as const);
  },

  bringBack: (libraryId, leftOutId) => {
    const leftOut = (state.leftOut ?? []).find(
      (one) => one.libraryId === libraryId && one.id === leftOutId,
    );

    if (leftOut === undefined) {
      return Promise.resolve(null);
    }

    state.leftOut = (state.leftOut ?? []).filter((one) => one.id !== leftOutId);

    return Promise.resolve({ leftOut, jobId: `job-${libraryId}` });
  },

  correctMatch: (mediaId) => {
    const item = state.media.find((one) => one.id === mediaId);

    if (item === undefined) {
      return Promise.resolve(null);
    }

    const family =
      item.metadata.seriesTitle === null || item.metadata.seriesTitle === undefined
        ? [item]
        : state.media.filter(
            (one) =>
              one.libraryId === item.libraryId &&
              one.metadata.seriesTitle === item.metadata.seriesTitle,
          );

    return Promise.resolve({ corrected: family.length, jobId: null });
  },

  forgetCorrection: (mediaId) =>
    Promise.resolve(
      state.media.some((one) => one.id === mediaId) ? { corrected: 1, jobId: null } : null,
    ),

  unmatch: (mediaId) =>
    Promise.resolve(
      state.media.some((one) => one.id === mediaId) ? { corrected: 1, jobId: null } : null,
    ),

  refreshTitle: (mediaId) =>
    Promise.resolve(
      state.media.some((one) => one.id === mediaId) ? { corrected: 1, jobId: null } : null,
    ),

  deleteMedia: (mediaId) => {
    if (!state.media.some((one) => one.id === mediaId)) {
      return Promise.resolve({ kind: "absent" });
    }

    state.media = state.media.filter((one) => one.id !== mediaId);

    return Promise.resolve({ kind: "deleted" });
  },

  deleteSeries: (seriesId) => {
    const files = state.media.filter((one) => seriesIdOf(state, one) === seriesId).length;

    if (files === 0) {
      return Promise.resolve({ kind: "absent" });
    }

    state.media = state.media.filter((one) => seriesIdOf(state, one) !== seriesId);

    return Promise.resolve({ kind: "deleted", files });
  },

  moveMedia: (mediaIds, toLibraryId) => {
    const moving = state.media.filter((one) => mediaIds.includes(one.id));

    if (moving.length === 0) {
      return Promise.resolve({ kind: "absent" });
    }

    state.media = state.media.map((one) =>
      mediaIds.includes(one.id) ? { ...one, libraryId: toLibraryId } : one,
    );

    return Promise.resolve({ kind: "moved", files: moving.length, jobId: null });
  },

  mediaIdsAt: () => Promise.resolve({}),

  readEntryFacts: () =>
    Promise.resolve({ media: {}, shows: {}, films: {}, books: {}, leftOut: [], issues: {} }),

  mediaPathsIn: () => Promise.resolve({}),

  rebuildArtefacts: (mediaId) =>
    Promise.resolve(
      state.media.some((one) => one.id === mediaId) ? { preview: true, trickplay: true } : null,
    ),

  setPreviewMoment: (mediaId, moment) => {
    const item = state.media.find((one) => one.id === mediaId);

    if (item === undefined) {
      return Promise.resolve({ kind: "absent" } satisfies PreviewMomentOutcome);
    }

    if (moment.atSeconds >= item.durationSeconds) {
      return Promise.resolve({
        kind: "beyondTheEnd",
        durationSeconds: item.durationSeconds,
      } satisfies PreviewMomentOutcome);
    }

    state.previewMoments = state.previewMoments ?? new Map<string, PreviewMoment>();
    state.previewMoments.set(mediaId, moment);

    return Promise.resolve({ kind: "set", moment } satisfies PreviewMomentOutcome);
  },

  clearPreviewMoment: (mediaId) =>
    Promise.resolve(
      state.media.some((one) => one.id === mediaId)
        ? { cleared: state.previewMoments?.delete(mediaId) ?? false }
        : null,
    ),

  clearParts: (libraryId, parts) => {
    const found = state.libraries.find((entry) => entry.id === libraryId);

    if (
      found === undefined ||
      !parts.some((part) => LIBRARY_PARTS_BY_KIND[found.kind].includes(part))
    ) {
      return Promise.resolve(null);
    }

    return Promise.resolve({ jobId: `clear-${libraryId}`, state: "queued" });
  },

  reset: (libraryId) => {
    if (!state.libraries.some((entry) => entry.id === libraryId)) {
      return Promise.resolve(null);
    }

    state.media = state.media.filter((item) => item.libraryId !== libraryId);

    return Promise.resolve({ jobId: `reset-${libraryId}`, state: "queued" });
  },

  remove: (libraryId) => {
    if (!state.libraries.some((entry) => entry.id === libraryId)) {
      return Promise.resolve(false);
    }

    state.libraries = state.libraries.filter((entry) => entry.id !== libraryId);
    state.media = state.media.filter((item) => item.libraryId !== libraryId);

    return Promise.resolve(true);
  },

  regeneratePreviews: (libraryId) =>
    Promise.resolve(
      state.libraries.some((entry) => entry.id === libraryId)
        ? { jobId: `regenerate-previews-${libraryId}`, state: "queued" }
        : null,
    ),

  remakePreviews: (libraryId) =>
    Promise.resolve(
      state.libraries.some((entry) => entry.id === libraryId)
        ? { jobId: `regenerate-previews-${libraryId}`, state: "queued" }
        : null,
    ),

  fetchLogos: (libraryId) =>
    Promise.resolve(
      state.libraries.some((entry) => entry.id === libraryId)
        ? { jobId: `fetch-logos-${libraryId}`, state: "queued" }
        : null,
    ),

  regenerateTrickplay: (libraryId) =>
    Promise.resolve(
      state.libraries.some((entry) => entry.id === libraryId)
        ? { jobId: `regenerate-trickplay-${libraryId}`, state: "queued" }
        : null,
    ),

  detectSegments: (libraryId) =>
    Promise.resolve(
      state.libraries.some((entry) => entry.id === libraryId)
        ? { jobId: `detect-segments-${libraryId}`, state: "queued" }
        : null,
    ),

  readScanState: () =>
    Promise.resolve({ state: "completed", phase: null, processed: null, total: null, item: null }),

  readBarePosterUrl: (mediaId) =>
    Promise.resolve(
      state.media.some((item) => item.id === mediaId)
        ? `https://images.test/bare-poster/${mediaId}.jpg`
        : null,
    ),

  readArtworkUrl: (mediaId, kind) =>
    Promise.resolve(
      state.media.some((item) => item.id === mediaId)
        ? `https://images.test/${kind}/${mediaId}.jpg`
        : null,
    ),

  readArtworkChoices: (mediaId) =>
    Promise.resolve(state.media.some((item) => item.id === mediaId) ? "unavailable" : "missing"),

  chooseArtwork: (mediaId) =>
    Promise.resolve(state.media.some((item) => item.id === mediaId) ? "unavailable" : "missing"),
});

export type { MemoryState };

export { createMemoryLibraryService };
