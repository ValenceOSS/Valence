import { narrationOfRelease } from "@ValenceRequests/mediaRequests/narrationOfRelease";
import { isIncompleteAlbum } from "@ValenceRequests/mediaRequests/isIncompleteAlbum";
import { toMessage } from "@ValenceI18n/toMessage";
import { isBookRequest } from "@ValenceContracts/functions/isBookRequest";
import { readBookFormat } from "@ValenceCore/releases/readBookFormat";
import { matchBook } from "@ValenceRequests/mediaRequests/matchBook";
import { isSeriesPack } from "@ValenceRequests/mediaRequests/isSeriesPack";
import { isVolumePack } from "@ValenceRequests/mediaRequests/isVolumePack";
import { isMusicRequest } from "@ValenceContracts/functions/isMusicRequest";
import { albumsInRelease } from "@ValenceRequests/mediaRequests/albumsInRelease";
import { songInRelease } from "@ValenceRequests/mediaRequests/songInRelease";
import { isNearTitle } from "@ValenceRequests/mediaRequests/isNearTitle";
import { matchRelease } from "@ValenceRequests/mediaRequests/matchRelease";
import { matchAnimeRelease } from "@ValenceRequests/mediaRequests/matchAnimeRelease";
import { judgeAnime } from "@ValenceRequests/profiles/judgeAnime";
import { judgeRelease } from "@ValenceRequests/profiles/judgeRelease";
import { rankReleases } from "@ValenceRequests/profiles/rankReleases";
import { isMissingFrom } from "@ValenceRequests/mediaRequests/isMissingFrom";
import { hashOfRelease } from "@ValenceCore/releases/hashOfRelease";
import { parseReleaseName } from "@ValenceCore/releases/parseReleaseName";
import type { Release, ReleaseProtocol } from "@ValenceContracts/schemas/Indexer";
import type { ParsedRelease } from "@ValenceContracts/schemas/ParsedRelease";
import type { Judgement, QualityProfile } from "@ValenceContracts/schemas/QualityProfile";
import type { BlockedReleaseRecord } from "@ValenceRequests/mediaRequests/BlockedReleaseRecord";
import type { MediaRequestRecord } from "@ValenceRequests/mediaRequests/MediaRequestRecord";
import type { RequestItemRecord } from "@ValenceRequests/mediaRequests/RequestItemRecord";
import type { Reading } from "@ValenceRequests/mediaRequests/matchAnimeRelease";
import type { AnimeNumbering } from "@ValenceContracts/schemas/Anime";
import { placeOfMusicQuality } from "@ValenceRequests/profiles/placeOfMusicQuality";

const WORTH_ITS_BYTES = 2 / 3;

/**
 * How much a release holds, counting seasons the request never asked for: the seasons its name
 * gives, or for a complete run every season up to the last there is, and its episodes, those it was
 * matched with and as many again for each season nobody asked for as a season that was asked for
 * has.
 *
 * @param parsed - What its name says.
 * @param covered - The request's films or episodes it was matched with.
 * @param lastSeason - The last regular season there is, where known.
 * @returns How many seasons and episodes it holds, and how many of its seasons were not asked for.
 */
const packOf = (
  parsed: Pick<ParsedRelease, "seasons" | "isCompleteSeries">,
  covered: readonly Pick<RequestItemRecord, "season">[],
  lastSeason: number | null,
): { seasons: number; episodes: number; unasked: number } => {
  const asked = new Set(covered.flatMap((item) => (item.season === null ? [] : [item.season])));
  const last = lastSeason ?? Math.max(0, ...asked);
  const seasons =
    parsed.seasons.length > 0
      ? parsed.seasons
      : parsed.isCompleteSeries
        ? Array.from({ length: last }, (_unused, at) => at + 1)
        : [...asked];
  const unasked = seasons.filter((season) => !asked.has(season)).length;
  const perSeason = asked.size === 0 ? 0 : covered.length / asked.size;

  return {
    seasons: seasons.length,
    episodes: covered.length + Math.round(unasked * perSeason),
    unasked,
  };
};

type JudgeForRequestOptions = {
  request: Pick<
    MediaRequestRecord,
    | "kind"
    | "title"
    | "artistName"
    | "aliases"
    | "year"
    | "runtimeMinutes"
    | "libraryLanguage"
    | "followsAfter"
    | "narrations"
    | "anime"
    | "numberingByGroup"
    | "animeAudio"
    | "preferredGroup"
  > &
    Partial<Pick<MediaRequestRecord, "song">>;
  items: readonly RequestItemRecord[];
  releases: readonly Release[];
  profile: QualityProfile;
  blocked: readonly (Pick<BlockedReleaseRecord, "title" | "reason"> &
    Partial<Pick<BlockedReleaseRecord, "infoHash">>)[];
  priorities: ReadonlyMap<string, number>;
  isFetching: (item: RequestItemRecord) => boolean;
  isTitleChecked?: boolean;
  keepsTheUnnamed?: boolean;
  isMissingHeeded?: boolean;
  takes?: ReadonlySet<ReleaseProtocol>;
  downloading?: readonly { title: string; infoHash: string | null }[];
  numbering?: AnimeNumbering | null;
};

type JudgedForRequest = {
  releases: Release[];
  judgements: Judgement[];
  pickedId: string | null;
  holding: ReadonlyMap<string, readonly RequestItemRecord[]>;
  unsettled: ReadonlyMap<string, { readings: Reading[]; guess: AnimeNumbering }>;
};

/**
 * Judges releases for one request: only those for it are kept, each judged against the request's
 * quality profile, and refused besides where it failed before, under that name or as the same
 * torrent under another, where everything it holds is here or on its way already, or where it is
 * no better than what an upgrade would replace — its quality and score against those of the
 * release filed, judged by the profile as it is now. An album filed short takes another of the same
 * quality, for its missing tracks; an album the library holds lossy, kept to be upgraded, takes only
 * a better quality than the library's copy.
 *
 * An audiobook release naming a narrator is held for that narration only; one naming none is held
 * for one narration at most, since nothing says which it is until its length is measured. They come back in the order they would be chosen,
 * with the pick, and what each would fetch.
 *
 * A release picked by hand is matched by its numbers alone, or an album by its title alone, since
 * whoever picked it knows what it is better than its name does. One an indexer found by the
 * title's catalogue id is taken under a title near the one asked for too, such as "The Office US"
 * for "The Office", since the id says what it is.
 *
 * A release claiming a whole season or a whole run is credited only with the episodes that had
 * aired the day it was made, so a pack of a show that has since come back does not answer for the
 * seasons that followed it.
 *
 * A pack spanning more than one season is refused where most of what it holds is already here or
 * not asked for. What it holds counts the seasons nobody asked for too, at the episodes a season
 * asked for has, and so does the size it is judged by. Fetching nine seasons to fill the gaps in one
 * is paid for in full and used in part, and the seasons on their own are the better way round to it.
 *
 * A profile that names no preferred language takes the one its library is set to, which is what
 * makes the setting worth having: an operator who has already said their films are in German
 * should not have to say it again on every profile.
 *
 * Anime is matched however its releases number it, and judged by the speech the show is wanted in
 * and the release group it is kept to. A release whose numbers could mean more than one set of
 * episodes is refused and said to be unsettled, with each way it could be read, for somebody to
 * answer which.
 *
 * @param request - What was asked for.
 * @param items - Its films or episodes.
 * @param releases - What the indexers found.
 * @param profile - The quality profile to judge against.
 * @param blocked - Releases that failed this request before.
 * @param priorities - Each indexer's priority, by its id.
 * @param isFetching - Whether a film or episode is one to fetch now.
 * @param isTitleChecked - Whether a release must be named for the request.
 * @param keepsTheUnnamed - Whether a release whose name does not say it is for the request is kept,
 *   refused for that, as somebody choosing by hand is shown it rather than left wondering where it
 *   went.
 * @param isMissingHeeded - Whether a release is left out for what its files were found not to
 *   hold, which somebody choosing by hand may know better than.
 * @param takes - The protocols a download client is on for, where known; a release of any other
 *   could never be sent, and is refused rather than chosen again on every search.
 * @param downloading - What is downloading for other requests, by name and torrent hash; the same
 *   release again is refused rather than fetched twice.
 * @param numbering - How somebody said an anime release numbers its episodes, where they did.
 * @returns The releases and their judgements in order, the pick, and what each would fetch.
 */
const judgeForRequest = ({
  request,
  items,
  releases,
  profile,
  blocked,
  priorities,
  isFetching,
  isTitleChecked = true,
  keepsTheUnnamed = false,
  isMissingHeeded = true,
  takes,
  downloading = [],
  numbering = null,
}: JudgeForRequestOptions): JudgedForRequest => {
  const downloadingTitles = new Set(downloading.map((one) => one.title.toLowerCase()));
  const downloadingHashes = new Set(
    downloading.flatMap((one) => (one.infoHash === null ? [] : [one.infoHash])),
  );
  const holding = new Map<string, RequestItemRecord[]>();
  const unsettled = new Map<string, { readings: Reading[]; guess: AnimeNumbering }>();
  const isAnime = request.kind === "series" && (request.anime ?? null) !== null;
  const animeOf = (parsed: ParsedRelease) =>
    judgeAnime(parsed, request.animeAudio ?? profile.animeAudio, request.preferredGroup ?? null);
  const blockedBecause = new Map(blocked.map((block) => [block.title, block.reason]));
  const blockedHashes = new Map(
    blocked.flatMap((block) =>
      block.infoHash === undefined || block.infoHash === null
        ? []
        : [[block.infoHash, block.reason] as const],
    ),
  );
  const judgedBy: QualityProfile = {
    ...profile,
    preferredLanguage: profile.preferredLanguage ?? request.libraryLanguage,
  };
  const isNoBetterThanFiled = (
    judgement: Pick<Judgement, "quality" | "score">,
    item: RequestItemRecord,
  ): boolean => {
    if (item.filedTitle === null) {
      const held = item.heldQuality ?? null;
      const place = held === null ? null : placeOfMusicQuality(held, judgedBy.musicQualities);

      return (
        held !== null &&
        judgement.quality <= (place === null ? 0 : judgedBy.musicQualities.length - place)
      );
    }

    const filedRelease: Release = {
      id: item.id,
      title: item.filedTitle,
      indexerId: item.indexerId ?? "",
      indexerName: "",
      protocol: "usenet",
      sizeBytes: null,
      seeders: null,
      leechers: null,
      grabs: null,
      publishedAt: null,
      categories: [],
      downloadUrl: null,
      magnetUrl: null,
      infoUrl: null,
      infoHash: null,
      downloadFactor: null,
      uploadFactor: null,
      minimumRatio: null,
      minimumSeedSeconds: null,
    };
    const filedParsed = parseReleaseName(item.filedTitle);
    const judgedFiled = judgeRelease(filedRelease, filedParsed, judgedBy);
    const filed = isAnime
      ? { ...judgedFiled, score: judgedFiled.score + animeOf(filedParsed).score }
      : judgedFiled;

    return isIncompleteAlbum(item)
      ? judgement.quality < filed.quality
      : judgement.quality < filed.quality ||
          (judgement.quality === filed.quality && judgement.score <= filed.score);
  };
  const judged = releases.flatMap((release) => {
    const parsed = parseReleaseName(release.title);
    const named =
      release.isFoundById === true &&
      [request.title, ...request.aliases].some((title) => isNearTitle(parsed.title, title))
        ? { ...request, aliases: [...request.aliases, parsed.title] }
        : request;
    const format = isBookRequest(request.kind) ? readBookFormat(release) : null;
    const narrated =
      format === "audiobook" ? narrationOfRelease(release.title, request.narrations ?? []) : null;
    const madeAt = release.publishedAt?.slice(0, 10) ?? null;
    const animeMatch = isAnime
      ? matchAnimeRelease(
          isTitleChecked ? named : { ...request, aliases: [...request.aliases, parsed.title] },
          items,
          parsed,
          release.title,
          madeAt,
          isTitleChecked,
          numbering,
        )
      : null;

    if (animeMatch?.kind === "ambiguous") {
      const asIs = judgeRelease(release, parsed, judgedBy, request.runtimeMinutes ?? undefined, 1);

      unsettled.set(release.id, { readings: animeMatch.readings, guess: animeMatch.guess });
      holding.set(release.id, []);

      return [
        {
          release,
          judgement: {
            ...asIs,
            rejections: [
              toMessage("requests.mediaRequests.judgeForRequest.whichEpisodeIsThis"),
              ...asIs.rejections,
            ],
            isRejected: true,
          },
        },
      ];
    }

    const covered = (
      animeMatch !== null
        ? animeMatch.kind === "matched"
          ? animeMatch.items
          : []
        : isBookRequest(request.kind)
          ? !isTitleChecked ||
            matchBook(request, release.title) ||
            isSeriesPack(request, release.title) ||
            isVolumePack(request, release.title)
            ? [...items]
            : []
          : request.kind === "song"
            ? songInRelease(request, items, release.title, isTitleChecked)
            : isMusicRequest(request.kind)
              ? albumsInRelease(request, items, parsed.title, isTitleChecked)
              : matchRelease(
                  isTitleChecked ? named : { ...request, title: parsed.title, aliases: [] },
                  items,
                  isTitleChecked ? parsed : { ...parsed, year: null },
                  madeAt,
                )
    )
      .filter((item) => format === null || (item.format ?? "ebook") === format)
      .filter(
        (item, _at, all) =>
          format !== "audiobook" ||
          (narrated === null
            ? all.indexOf(item) === 0
            : (item.narration ?? null) === null || item.narration === narrated),
      );

    if (covered.length === 0) {
      if (!keepsTheUnnamed) {
        return [];
      }

      const unnamed = judgeRelease(
        release,
        parsed,
        judgedBy,
        request.runtimeMinutes ?? undefined,
        1,
        isBookRequest(request.kind),
      );
      const rejections = [
        toMessage("requests.mediaRequests.judgeForRequest.itsNameDoesNotSayItIs"),
        ...unnamed.rejections,
      ];

      holding.set(release.id, []);

      return [{ release, judgement: { ...unnamed, rejections, isRejected: true } }];
    }

    const hash = hashOfRelease(release);
    const wanted = covered.filter(isFetching);
    const fetched = wanted.filter(
      (item) => !isMissingHeeded || !isMissingFrom(item, release.title, hash),
    );
    const pack = packOf(parsed, covered, request.followsAfter);
    const judgedAlone = judgeRelease(
      release,
      parsed,
      judgedBy,
      request.runtimeMinutes ?? undefined,
      pack.episodes,
      isBookRequest(request.kind),
    );
    const anime = isAnime ? animeOf(parsed) : null;
    const judgement =
      anime === null
        ? judgedAlone
        : {
            ...judgedAlone,
            score: judgedAlone.score + anime.score,
            rejections: [...judgedAlone.rejections, ...anime.rejections],
            reasons: [...judgedAlone.reasons, ...anime.reasons],
            holds: covered
              .flatMap((item) =>
                item.season === null || item.episode === null
                  ? []
                  : [{ season: item.season, episode: item.episode }],
              )
              .toSorted(
                (left, right) => left.season - right.season || left.episode - right.episode,
              ),
          };
    const reason =
      blockedBecause.get(release.title) ?? (hash === null ? undefined : blockedHashes.get(hash));
    const isWholeRun = parsed.isCompleteSeries || parsed.seasons.length > 1;
    const isMostlyUnwanted =
      isWholeRun && fetched.length > 0 && fetched.length / pack.episodes < WORTH_ITS_BYTES;
    const seasonsWanted = new Set(fetched.map((item) => item.season)).size;
    const rejections = [
      ...judgement.rejections,
      ...(reason === undefined
        ? []
        : [toMessage("requests.mediaRequests.judgeForRequest.itFailedBeforeReason", { reason })]),
      ...(fetched.length > 0 || (wanted.length > 0 && reason !== undefined)
        ? []
        : wanted.length > 0
          ? [
              toMessage(
                request.kind === "series"
                  ? "requests.mediaRequests.itsFilesHoldNoEpisodeWanted"
                  : "requests.mediaRequests.itsFilesHoldNothingWanted",
              ),
            ]
          : [toMessage("requests.mediaRequests.judgeForRequest.everythingItHoldsIsHereOr")]),
      ...(downloadingTitles.has(release.title.toLowerCase()) ||
      (hash !== null && downloadingHashes.has(hash))
        ? [toMessage("requests.mediaRequests.judgeForRequest.itIsAlreadyDownloading")]
        : []),
      ...(takes === undefined || takes.has(release.protocol)
        ? []
        : [
            toMessage(
              release.protocol === "torrent"
                ? "requests.downloads.noTorrentClient"
                : "requests.downloads.noUsenetClient",
            ),
          ]),
      ...(isMostlyUnwanted
        ? [
            pack.unasked > 0
              ? toMessage("requests.mediaRequests.judgeForRequest.onlySomeSeasonsWanted", {
                  wanted: seasonsWanted.toString(),
                  held: pack.seasons.toString(),
                })
              : toMessage("requests.mediaRequests.judgeForRequest.onlySomeEpisodesWanted", {
                  wanted: fetched.length.toString(),
                  held: covered.length.toString(),
                }),
          ]
        : []),
      ...(fetched.some((item) => isNoBetterThanFiled(judgement, item))
        ? [toMessage("requests.mediaRequests.judgeForRequest.itIsNoBetterThanWhat")]
        : []),
    ];

    holding.set(release.id, fetched);

    return [
      {
        release,
        judgement: {
          ...judgement,
          rejections,
          isRejected: rejections.length > 0,
          ...(narrated === null ? {} : { narration: narrated }),
        },
      },
    ];
  });

  return {
    ...rankReleases(
      judged.map((pair) => pair.release),
      judged.map((pair) => pair.judgement),
      priorities,
      new Map([...holding].map(([id, items]) => [id, items.length])),
    ),
    holding,
    unsettled,
  };
};

export type { JudgedForRequest };

export { judgeForRequest };
