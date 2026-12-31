import { placeInEpisodeOrder } from "@ValenceServer/library/placeInEpisodeOrder";
import { namesOfJobs } from "@ValenceServer/library/namesOfJobs";
import { wait } from "@ValenceCore/functions/wait";
import { readContentAdvice } from "@ValenceServer/library/readContentAdvice";
import { CATALOGUE_IMAGES } from "@ValenceServer/images/CATALOGUE_IMAGES";
import { z } from "zod";
import { createAnswerKeeper } from "@ValenceServer/sources/createAnswerKeeper";
import { nameOfSource } from "@ValenceServer/sources/nameOfSource";
import { reportStatus } from "@ValenceServer/sources/reportStatus";
import { troubleWatch } from "@ValenceServer/sources/troubleWatch";
import { CAST_STORED } from "@ValenceContracts/schemas/Person";
import { JsonValueSchema } from "@ValenceContracts/schemas/JsonValue";
import type { JsonValue } from "@ValenceContracts/schemas/JsonValue";
import { episodeNumbersOf } from "@ValenceCore/functions/episodeNumbersOf";
import { parseName } from "@ValenceServer/library/naming/parseName";
import { nameOfFile } from "@ValenceServer/library/nameOfFile";
import { artworkOptionsOf } from "@ValenceServer/library/artworkOptionsOf";
import { pickLogo } from "@ValenceServer/library/pickLogo";
import { createCatalogueGate } from "@ValenceServer/library/createCatalogueGate";
import type {
  CastMember,
  CatalogueList,
  CatalogueMatch,
  CataloguePaged,
  CatalogueSearching,
  Metadata,
  MetadataProvider,
  SeriesReach,
} from "@ValenceServer/library/MetadataProvider";
import { releaseFactsOf } from "@ValenceServer/library/releaseFactsOf";
import { discoverParameters } from "@ValenceServer/library/discoverParameters";
import { readCertifications } from "@ValenceServer/library/readCertifications";
import { readRequestCatalogue } from "@ValenceServer/library/readRequestCatalogue";
import { t } from "@ValenceI18n/t";
import { likenessIn } from "@ValenceServer/likeness/likenessIn";

const DEFAULT_BASE_URL = "https://api.themoviedb.org/3";

/**
 * Decides which kind of credential an operator pasted, since the catalogue takes both an older key
 * and a newer token and they are sent in different places — one as a query parameter, one as a
 * bearer header.
 *
 * @param key - What the operator configured.
 * @returns Whether it is the newer kind.
 */
const isAccessToken = (key: string): boolean => key.split(".").length === 3 && key.startsWith("ey");

const DEFAULT_IMAGE_BASE_URL = CATALOGUE_IMAGES;

const RETRIES = 3;

const AT_ONCE = 4;

const REMEMBERED = 4000;

const BACKOFF_MILLISECONDS = 500;

const TOO_MANY = 429;

/**
 * Decides whether asking the catalogue again could produce a different answer. A rate limit or a
 * server fault will pass; a bad key or a film that does not exist will not, and retrying those only
 * makes a scan slower.
 *
 * @param status - What the catalogue answered with.
 * @returns Whether the request is worth repeating.
 */
const isWorthRetrying = (status: number): boolean => status === TOO_MANY || status >= 500;

const PersonResponseSchema = z.object({
  id: z.number().int().positive(),
  name: z.string(),
  profile_path: z.string().nullish(),
  biography: z.string().nullish(),
  birthday: z.string().nullish(),
  place_of_birth: z.string().nullish(),
  deathday: z.string().nullish(),
  known_for_department: z.string().nullish(),
  gender: z.number().nullish(),
  also_known_as: z.array(z.string()).nullish(),
  external_ids: z.object({ instagram_id: z.string().nullish() }).nullish(),
  images: z
    .object({ profiles: z.array(z.object({ file_path: z.string() })).default([]) })
    .nullish(),
});

const SearchResultSchema = z.object({
  id: z.number(),
  title: z.string().optional(),
  name: z.string().optional(),
  original_title: z.string().optional(),
  original_name: z.string().optional(),
  release_date: z.string().optional(),
  first_air_date: z.string().optional(),
  overview: z.string().optional(),
  poster_path: z.string().nullish(),
  backdrop_path: z.string().nullish(),
  vote_average: z.number().optional(),
});

const PersonWorkEntrySchema = SearchResultSchema.extend({
  media_type: z.string().optional(),
  popularity: z.number().optional(),
  genre_ids: z.array(z.number()).default([]),
  episode_count: z.number().optional(),
  character: z.string().nullish(),
  job: z.string().nullish(),
});

const PersonWorkResponseSchema = z.object({
  cast: z.array(PersonWorkEntrySchema).default([]),
  crew: z.array(PersonWorkEntrySchema).default([]),
});

const NOT_THEIR_WORK_GENRES: ReadonlySet<number> = new Set([10763, 10767]);

const MOST_OF_A_PERSONS_WORK = 60;

const FEWEST_EPISODES_OF_THEIR_WORK = 3;

const MOST_OF_A_PERSONS_TIMELINE = 300;

const GENDERS: Readonly<Record<number, "female" | "male" | "nonBinary">> = {
  1: "female",
  2: "male",
  3: "nonBinary",
};

const IN_LATIN_LETTERS = /^[\p{Script=Latin}\s.'-]+$/u;

const MOST_OTHER_NAMES = 2;

const MOST_PORTRAITS = 10;

const FindResponseSchema = z.object({
  movie_results: z.array(z.object({ id: z.number() })).default([]),
  tv_results: z.array(z.object({ id: z.number() })).default([]),
});

const PeopleResponseSchema = z.object({
  results: z
    .array(
      z.object({
        id: z.number().int().positive(),
        name: z.string(),
        profile_path: z.string().nullish(),
        known_for: z
          .array(z.object({ title: z.string().optional(), name: z.string().optional() }))
          .default([]),
      }),
    )
    .default([]),
});

const MOST_PEOPLE_FOUND = 12;

const SearchResponseSchema = z.object({
  results: z.array(SearchResultSchema).default([]),
  total_pages: z.number().int().nonnegative().default(1),
  total_results: z.number().int().nonnegative().optional(),
});

const CompanyResponseSchema = z.object({
  id: z.number(),
  name: z.string(),
  logo_path: z.string().nullish(),
});

const CATALOGUE_ANSWER_LIVES_FOR_MS = 6 * 60 * 60 * 1000;

const LIST_PATHS: Readonly<Record<CatalogueList, Record<"tv" | "movie", string>>> = {
  trending: { movie: "/trending/movie/week", tv: "/trending/tv/week" },
  popular: { movie: "/movie/popular", tv: "/tv/popular" },
  upcoming: { movie: "/movie/upcoming", tv: "/tv/on_the_air" },
};

const GenreListSchema = z.object({
  genres: z.array(z.object({ id: z.number().int(), name: z.string() })).default([]),
});

const STUDIO_IDS = [2, 420, 174, 33, 4, 5, 127928, 3, 1, 521, 10342, 41077] as const;

const STUDIO_LOGO = "w300";

const CAST_DESCRIBED = 12;

const LogoSchema = z.object({
  file_path: z.string(),
  iso_639_1: z.string().nullish(),
  width: z.number().default(0),
  vote_average: z.number().default(0),
  vote_count: z.number().default(0),
});

const PictureSchema = LogoSchema.extend({ height: z.number().default(0) });

const ImagesResponseSchema = z.object({
  logos: z.array(PictureSchema).default([]),
  posters: z.array(PictureSchema).default([]),
  backdrops: z.array(PictureSchema).default([]),
  stills: z.array(PictureSchema).default([]),
});

type SearchResult = z.infer<typeof SearchResultSchema>;

const SEASONS_READ_FOR_A_DATE = 3;

const SeasonResponseSchema = z.object({
  overview: z.string().optional(),
  poster_path: z.string().nullish(),
  air_date: z.string().nullish(),
  episodes: z
    .array(
      z.object({
        id: z.number().int().positive().optional(),
        episode_number: z.number().int(),
        name: z.string().optional(),
        overview: z.string().optional(),
        still_path: z.string().nullish(),
        air_date: z.string().nullish(),
        crew: z
          .array(z.object({ name: z.string(), job: z.string().optional() }))
          .catch([])
          .default([]),
        guest_stars: z
          .array(
            z.object({
              id: z.number().int().positive().nullish(),
              name: z.string(),
              character: z.string().optional(),
              profile_path: z.string().nullish(),
            }),
          )
          .catch([])
          .default([]),
      }),
    )
    .default([]),
});

const EpisodeGroupListSchema = z.object({
  results: z
    .array(
      z.object({
        id: z.string(),
        name: z.string().catch(""),
        type: z.number().int().catch(0),
      }),
    )
    .catch([]),
});

const EpisodeGroupSchema = z.object({
  groups: z
    .array(
      z.object({
        name: z.string().catch(""),
        order: z.number().int().catch(0),
        episodes: z
          .array(
            z.object({
              season_number: z.number().int().nonnegative(),
              episode_number: z.number().int().nonnegative(),
              order: z.number().int().catch(0),
              name: z.string().optional().catch(undefined),
              overview: z.string().optional().catch(undefined),
              air_date: z.string().nullable().optional().catch(undefined),
              still_path: z.string().nullable().optional().catch(undefined),
            }),
          )
          .catch([]),
      }),
    )
    .catch([]),
});

const MOST_EPISODE_GROUPS = 10;

/**
 * Whether a catalogue's crew job is directing.
 *
 * @param job - The job, as the catalogue names it.
 * @returns Whether it is.
 */
const DIRECTING = (job: string): boolean => job === "Director";

/**
 * Whether a catalogue's crew job is writing, for the screen or the book it came from.
 *
 * @param job - The job, as the catalogue names it.
 * @returns Whether it is.
 */
const WRITING = (job: string): boolean =>
  job === "Writer" ||
  job === "Screenplay" ||
  job === "Story" ||
  job === "Teleplay" ||
  job === "Novel" ||
  job === "Author";

const APPENDED = "credits,release_dates,content_ratings,external_ids,keywords,recommendations";

const APPENDED_WITH_VIDEOS = `${APPENDED},videos`;

const DetailResponseSchema = z.object({
  id: z.number(),
  title: z.string().optional(),
  name: z.string().optional(),
  original_title: z.string().optional(),
  original_name: z.string().optional(),
  original_language: z.string().optional(),
  origin_country: z.array(z.string()).catch([]).default([]),
  production_countries: z
    .array(z.object({ iso_3166_1: z.string() }))
    .catch([])
    .default([]),
  created_by: z
    .array(z.object({ name: z.string() }))
    .catch([])
    .default([]),
  tagline: z.string().optional(),
  overview: z.string().optional(),
  release_date: z.string().optional(),
  first_air_date: z.string().optional(),
  poster_path: z.string().nullish(),
  backdrop_path: z.string().nullish(),
  vote_average: z.number().optional(),
  budget: z.number().nonnegative().optional(),
  revenue: z.number().nonnegative().optional(),
  status: z.string().optional(),
  imdb_id: z.string().nullish(),
  next_episode_to_air: z
    .object({
      air_date: z.string().nullish(),
      season_number: z.number().int(),
      episode_number: z.number().int(),
      name: z.string().optional(),
    })
    .nullish(),
  last_episode_to_air: z
    .object({
      air_date: z.string().nullish(),
      season_number: z.number().int(),
      episode_number: z.number().int(),
      name: z.string().optional(),
    })
    .nullish(),
  external_ids: z
    .object({ imdb_id: z.string().nullish(), tvdb_id: z.number().int().positive().nullish() })
    .optional(),
  genres: z.array(z.object({ name: z.string() })).default([]),
  production_companies: z
    .array(z.object({ name: z.string() }))
    .catch([])
    .default([]),
  networks: z
    .array(z.object({ name: z.string() }))
    .catch([])
    .default([]),
  seasons: z
    .array(
      z.object({
        season_number: z.number().int(),
        episode_count: z.number().int().nonnegative(),
        air_date: z.string().nullish(),
        name: z.string().nullish(),
        overview: z.string().nullish(),
        poster_path: z.string().nullish(),
      }),
    )
    .default([]),
  release_dates: z
    .object({
      results: z
        .array(
          z.object({
            iso_3166_1: z.string(),
            release_dates: z
              .array(
                z.object({
                  certification: z.string().optional(),
                  descriptors: z.array(z.string()).optional(),
                }),
              )
              .default([]),
          }),
        )
        .default([]),
    })
    .optional(),
  content_ratings: z
    .object({
      results: z
        .array(
          z.object({
            iso_3166_1: z.string(),
            rating: z.string().optional(),
            descriptors: z.array(z.string()).optional(),
          }),
        )
        .default([]),
    })
    .optional(),
  credits: z
    .object({
      cast: z
        .array(
          z.object({
            id: z.number().int().positive().nullish(),
            name: z.string(),
            character: z.string().optional(),
            profile_path: z.string().nullish(),
          }),
        )
        .default([]),
      crew: z
        .array(z.object({ name: z.string(), job: z.string().optional() }))
        .catch([])
        .default([]),
    })
    .optional(),
  videos: z
    .object({
      results: z
        .array(
          z.object({
            key: z.string(),
            site: z.string(),
            type: z.string(),
            official: z.boolean().optional(),
          }),
        )
        .default([]),
    })
    .optional(),
});

const TitleResponseSchema = DetailResponseSchema.extend({
  runtime: z.number().int().nullish(),
  episode_run_time: z.array(z.number().int()).default([]),
});

type Fetcher = (
  url: string,
  headers?: Record<string, string>,
) => Promise<{ ok: boolean; status: number; json: () => Promise<JsonValue> }>;

type CreateCatalogueMetadataProviderOptions = {
  readApiKey: () => Promise<string | null>;
  readWantsTrailers?: () => Promise<boolean>;
  baseUrl?: string;
  imageBaseUrl?: string;
  fetchImpl?: Fetcher;
  onProblem?: (reason: string) => void;
};

/**
 * Reads the year out of a catalogue's release date, which is absent for anything unreleased and an
 * empty string for plenty of entries that are.
 *
 * @param date - The date as the catalogue gave it.
 * @returns The year, or null where there was none to read.
 */
const readYear = (date: string | undefined): number | null => {
  const year = Number(date?.slice(0, 4));

  return Number.isInteger(year) && year > 1870 ? year : null;
};

/**
 * Strips a title to the letters and digits in it, in any script, so that punctuation, spacing and
 * case cannot make two spellings of the same title look different.
 *
 * @param value - The title as written.
 * @returns The title as letters and digits alone.
 */
const normalizeTitle = (value: string): string =>
  value
    .normalize("NFKC")
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .trim();

const TITLE_EXACT = 8;

const TITLE_WHOLE_WORDS_BEFORE = 4;

const YEAR_EXACT = 2;

const YEAR_ADJACENT = 1;

const SECONDS_IN_MINUTE = 60;

const SEASON_CHECKS = 5;

/**
 * Scores a catalogue title against the one a file named, the way Jellyfin does: the same title
 * scores highest, one that starts with it and carries on with more words half that, and anything
 * else nothing — so `Wall` never half matches `Wall Street`.
 *
 * @param wanted - The file's title, normalised.
 * @param title - A title the catalogue gave.
 * @returns The score.
 */
const scoreTitle = (wanted: string, title: string | undefined): number => {
  const found = normalizeTitle(title ?? "");

  if (found === wanted) {
    return TITLE_EXACT;
  }

  return found.length > wanted.length && found.startsWith(wanted) && found[wanted.length] === " "
    ? TITLE_WHOLE_WORDS_BEFORE
    : 0;
};

/**
 * Scores a catalogue entry's year against the one a file named: the same year scores, and so does
 * one a year either side, since a release date in one country routinely straddles a new year.
 *
 * @param year - The file's year, where it gave one.
 * @param found - The entry's year.
 * @returns The score.
 */
const scoreYear = (year: number | null, found: number | null): number => {
  if (year === null || found === null) {
    return 0;
  }

  const apart = Math.abs(found - year);

  return apart === 0 ? YEAR_EXACT : apart === 1 ? YEAR_ADJACENT : 0;
};

/**
 * Whether a catalogue entry's titles agree with the one a file named: the same, or one starting
 * with the other's words, so `The Office (US)` agrees with `The Office` while an unrelated entry
 * that happens to share an identifier with it does not.
 *
 * @param wanted - The file's title.
 * @param titles - The entry's titles, in the catalogue's language and its original one.
 * @returns Whether any of them agrees.
 */
const titlesAgree = (wanted: string, titles: (string | undefined)[]): boolean => {
  const normalised = normalizeTitle(wanted);

  return (
    normalised === "" ||
    titles.some(
      (title) =>
        title !== undefined &&
        (scoreTitle(normalised, title) > 0 || scoreTitle(normalizeTitle(title), wanted) > 0),
    )
  );
};

/**
 * Every entry a catalogue offered that is equally the likeliest answer, scored the way Jellyfin
 * scores them: on the title, in the catalogue's language or its original one, and then the year.
 * Where nothing scores at all the catalogue's own first answer is kept, since its order is what
 * settles a title that needs fuzzy matching.
 *
 * All of the joint best rather than one of them, because a title and a year do not always name one
 * film. Two films called Good Boy came out in 2026, so both score exactly alike, and picking one of
 * them is picking whichever the catalogue happened to list first. Handing back the tie lets the
 * running time settle it, and where it cannot, the catalogue's order does.
 *
 * @param candidates - What the catalogue offered, in its order.
 * @param wanted - The title read from the file.
 * @param year - The year read from the file, where it had one.
 * @returns The joint best entries, in the catalogue's order.
 */
const bestMatches = (
  candidates: readonly SearchResult[],
  wanted: string,
  year: number | null,
): SearchResult[] => {
  const normalised = normalizeTitle(wanted);
  const scored = candidates.map((entry) => ({
    entry,
    score:
      (normalised === ""
        ? 0
        : Math.max(
            scoreTitle(normalised, entry.title ?? entry.name),
            scoreTitle(normalised, entry.original_title ?? entry.original_name),
          )) + scoreYear(year, readYear(entry.release_date ?? entry.first_air_date)),
  }));
  const best = Math.max(0, ...scored.map((one) => one.score));

  if (best === 0) {
    return candidates[0] === undefined ? [] : [candidates[0]];
  }

  return scored.filter((one) => one.score === best).map((one) => one.entry);
};

/**
 * Every entry whose title matches the file's at all, best first and in the catalogue's order among
 * equals, for when the likeliest answers turn out not to hold what is on disk.
 *
 * @param candidates - What the catalogue offered, in its order.
 * @param wanted - The title read from the file.
 * @param year - The year read from the file, where it had one.
 * @returns The entries whose titles match, best first.
 */
const titledMatches = (
  candidates: readonly SearchResult[],
  wanted: string,
  year: number | null,
): SearchResult[] => {
  const normalised = normalizeTitle(wanted);

  if (normalised === "") {
    return [];
  }

  return candidates
    .map((entry, order) => {
      const title = Math.max(
        scoreTitle(normalised, entry.title ?? entry.name),
        scoreTitle(normalised, entry.original_title ?? entry.original_name),
      );

      return {
        entry,
        order,
        title,
        score: title + scoreYear(year, readYear(entry.release_date ?? entry.first_air_date)),
      };
    })
    .filter((one) => one.title > 0)
    .toSorted((left, right) => right.score - left.score || left.order - right.order)
    .map((one) => one.entry);
};

/**
 * Whether a programme's seasons, as the catalogue lists them, reach as far as the episodes on disk.
 *
 * @param seasons - The programme's seasons and how many episodes each has.
 * @param reach - The furthest season on disk, and the furthest episode in it.
 * @returns Whether the programme has that episode.
 */
const reachesEpisode = (
  seasons: readonly { season_number: number; episode_count: number }[],
  reach: SeriesReach,
): boolean =>
  seasons.some((one) => one.season_number === reach.season && one.episode_count >= reach.episode);

/**
 * The words a catalogue is searched with: everything that is not a letter, a number or a mark
 * becomes a space, the interpunct in a title such as `WALL·E` aside.
 *
 * @param name - The name to search for.
 * @returns The search.
 */
const searchNameOf = (name: string): string => name.replace(/[^\p{L}\p{N}\p{M}·]+/gu, " ").trim();

/**
 * Settles a tie by how long the film runs.
 *
 * Two films sharing a title and a year are told apart by almost anything else, and the length is
 * the one thing already known about the file without asking anybody. A seventy-three minute file is
 * not the hundred and ten minute film of the same name, however alike their titles read.
 *
 * Left unsettled where nothing offered a runtime, since guessing here is what the tie was about.
 *
 * @param candidates - The tied entries, each with the runtime the catalogue gives it.
 * @param minutes - How long the file actually runs.
 * @returns The closest entry, or nothing where no runtime was known.
 */
const closestToRuntime = (
  candidates: readonly { entry: SearchResult; runtimeMinutes: number | null }[],
  minutes: number,
): SearchResult | undefined => {
  const known = candidates.filter(
    (one): one is { entry: SearchResult; runtimeMinutes: number } =>
      one.runtimeMinutes !== null && one.runtimeMinutes > 0,
  );

  const [closest] = known.sort(
    (left, right) =>
      Math.abs(left.runtimeMinutes - minutes) - Math.abs(right.runtimeMinutes - minutes),
  );

  return closest?.entry;
};

/**
 * Builds the address of a catalogue image at a width worth fetching — the catalogue offers sizes up
 * to originals measured in megabytes, and a poster in a grid is a few hundred pixels wide.
 *
 * @param base - Where the catalogue serves its images from.
 * @param path - The image path the catalogue gave.
 * @param size - Which of the catalogue's sizes to ask for.
 * @returns The full address, or null where the catalogue gave no image.
 */
const imageUrl = (base: string, path: string | null | undefined, size: string): string | null =>
  path === null || path === undefined || path === "" ? null : `${base}/${size}${path}`;

/**
 * A title the catalogue listed, as offered to choose from: its catalogue id, title, year, synopsis
 * and poster.
 *
 * @param entry - What the catalogue listed.
 * @param kind - Whether it is a film or a series.
 * @param fallback - The title to give it where the catalogue names nothing.
 * @param base - Where the catalogue keeps its images.
 * @returns It as a match.
 */
const matchOf = (
  entry: SearchResult,
  kind: "tv" | "movie",
  fallback: string,
  base: string,
): CatalogueMatch => ({
  externalId: entry.id.toString(),
  kind,
  title: entry.title ?? entry.name ?? fallback,
  year: readYear(entry.release_date ?? entry.first_air_date),
  overview: entry.overview === undefined || entry.overview === "" ? null : entry.overview,
  posterUrl: imageUrl(base, entry.poster_path, "w342"),
});

/**
 * Reads metadata from an online catalogue — descriptions, cast, artwork, ratings — for files whose
 * names alone say little. Everything it answers with is chosen against what the filename said, and a
 * catalogue that is unreachable, throttled or simply ignorant of a file leaves the filename reader's
 * answer standing rather than failing the scan.
 *
 * @param options - The credential to use, which catalogue to ask, and how to report a problem.
 * @returns The provider, ready to be asked about files.
 */
/**
 * Picks the trailer to remember out of everything a catalogue has filmed about a title: teasers,
 * clips, featurettes and half a dozen trailers in as many languages.
 *
 * Only YouTube, because that is the only thing Valence can play one from, and an official one ahead
 * of a fan cut. Nothing is what a title with no trailer gets, which is most of them.
 *
 * @param detail - The videos the catalogue appended to its own record.
 * @returns The YouTube identifier of the trailer, or null.
 */
const youTubeTrailerIn = (
  detail: Pick<z.infer<typeof DetailResponseSchema>, "videos">,
): string | null => {
  const filmed = (detail.videos?.results ?? []).filter(
    (video) => video.site === "YouTube" && video.type === "Trailer",
  );

  return (filmed.find((video) => video.official === true) ?? filmed[0])?.key ?? null;
};

const createCatalogueMetadataProvider = ({
  readApiKey,
  readWantsTrailers = () => Promise.resolve(false),
  baseUrl = DEFAULT_BASE_URL,
  imageBaseUrl = DEFAULT_IMAGE_BASE_URL,
  fetchImpl,
  onProblem,
}: CreateCatalogueMetadataProviderOptions): MetadataProvider => {
  const gate = createCatalogueGate(AT_ONCE);
  const said = createAnswerKeeper<JsonValue | null>(CATALOGUE_ANSWER_LIVES_FOR_MS, {
    holds: REMEMBERED,
  });

  const call: Fetcher =
    fetchImpl ??
    (async (url: string, headers?: Record<string, string>) => {
      const response = await fetch(url, headers === undefined ? {} : { headers });

      return {
        ok: response.ok,
        status: response.status,
        json: async (): Promise<JsonValue> => JsonValueSchema.parse(await response.json()),
      };
    });

  /**
   * Reads the credential to ask with, reporting that there is none, so a search with no key set
   * says to add one rather than that nothing was found.
   *
   * @returns The key, or nothing where none is set.
   */
  const readKey = async (): Promise<string | null> => {
    const key = await readApiKey();

    if (key === null || key === "") {
      troubleWatch.report({ source: nameOfSource(baseUrl), reason: "keyMissing" });
    }

    return key;
  };

  const ask = async (
    path: string,
    key: string,
    query: Record<string, string>,
  ): Promise<JsonValue | null> => {
    const isToken = isAccessToken(key);
    const parameters = new URLSearchParams(isToken ? query : { api_key: key, ...query });
    const source = nameOfSource(baseUrl);

    const reach = async () => {
      try {
        return await gate.run(() =>
          call(
            `${baseUrl}${path}?${parameters.toString()}`,
            isToken ? { authorization: `Bearer ${key}` } : undefined,
          ),
        );
      } catch (error) {
        troubleWatch.report({ source, reason: "unreachable" });

        throw error;
      }
    };

    for (let attempt = 0; attempt <= RETRIES; attempt += 1) {
      const response = await reach();

      if (response.ok) {
        return response.json();
      }

      if (!isWorthRetrying(response.status) || attempt === RETRIES) {
        onProblem?.(
          t("server.library.catalogueMetadataProvider.theCatalogueAnsweredStatusForPath", {
            status: response.status.toString(),
            path,
          }),
        );

        reportStatus(baseUrl, response.status);

        return null;
      }

      const backoff = BACKOFF_MILLISECONDS * 2 ** attempt;

      if (response.status === TOO_MANY) {
        gate.holdFor(backoff);
      }

      await wait(backoff);
    }

    return null;
  };

  /**
   * Asks the catalogue for something, or hands back what it already said.
   *
   * A library is full of files that want the same answer — every episode of a programme asks after
   * the same series, and every episode of a season after the same season. Asked once each, a
   * programme of ninety episodes costs a handful of requests rather than nearly three hundred.
   *
   * What is remembered is the promise rather than the answer, so files being read at the same time
   * share one request in flight instead of each starting their own.
   *
   * An answer is kept for six hours rather than for as long as the process runs, which would make a
   * catalogue the server had once read unchangeable until it was restarted: a season that aired
   * afterwards would never appear, and neither would a correction made upstream. Six
   * hours is long enough that one scan of a large library asks each question once, which is the
   * burst this is for and which can run for hours, and short enough that a season airing today is
   * on the show's page today. See VAL-221.
   *
   * Only an answer is kept: what the catalogue said, or that it has no such thing. A rate limit, a
   * fault, a refused key or an unreachable network is forgotten once the request is over, so the
   * next one asks again, and whoever asked hears what went wrong. Kept, one throttled moment in a
   * scan would leave a film's exact name searching to nothing for six hours.
   *
   * @param path - The catalogue path being asked for.
   * @param key - The credential to ask with.
   * @param query - What to ask for.
   * @returns What the catalogue said, or null where it would not say.
   */
  const request = async (path: string, key: string, query: Record<string, string>) => {
    const at = `${path}?${new URLSearchParams(query).toString()}`;

    return said.keep(at, () => ask(path, key, query));
  };

  /**
   * Picks the logo the catalogue would draw a title with: in the language the library prefers, or
   * failing that whatever it has, the best of them.
   *
   * @param externalId - The title.
   * @param isSeries - Whether it is a programme.
   * @param key - The credential to ask with.
   * @returns Where the logo is kept in the catalogue, or null where it has none.
   */
  const pickTheLogo = async (
    externalId: string,
    isSeries: boolean,
    key: string,
    language = "en",
  ): Promise<string | null> => {
    const path = `/${isSeries ? "tv" : "movie"}/${externalId}/images`;

    /**
     * Asks the catalogue for logos twice: first in the language the library prefers, then without a
     * language at all. One request cannot express "this language, or failing that anything", and asking
     * wide first means taking whichever logo the catalogue happens to list first.
     *
     * @param query - Which languages to ask for, in the catalogue's own terms.
     * @returns Every logo found, the preferred language first.
     */
    const readLogos = async (query: Record<string, string>) => {
      const images = ImagesResponseSchema.safeParse(await request(path, key, query));

      return images.success ? images.data.logos : [];
    };

    const spoken = language.slice(0, 2);
    const found = await readLogos({
      include_image_language: spoken === "en" ? "en,null" : `${spoken},en,null`,
    });
    const logos = found.length > 0 ? found : await readLogos({});

    return (
      pickLogo(
        logos.map((logo) => ({
          filePath: logo.file_path,
          language: logo.iso_639_1 ?? null,
          width: logo.width,
          voteAverage: logo.vote_average,
          voteCount: logo.vote_count,
        })),
      )?.filePath ?? null
    );
  };

  /**
   * Reads a page of what the catalogue finds of a kind by a name.
   *
   * @param searching - The words, the kind, and which page, counting from one.
   * @returns The page, and whether there is more after it.
   */
  const searchPages = async ({
    query,
    kind,
    page,
  }: CatalogueSearching): Promise<CataloguePaged> => {
    const key = await readKey();

    if (key === null || key === "") {
      return { matches: [], hasMore: false };
    }

    const results = SearchResponseSchema.safeParse(
      await request(`/search/${kind}`, key, {
        query,
        ...(page === 1 ? {} : { page: page.toString() }),
      }),
    );

    if (!results.success) {
      return { matches: [], hasMore: false };
    }

    return {
      matches: results.data.results.map((entry) => matchOf(entry, kind, query, imageBaseUrl)),
      hasMore: page < results.data.total_pages,
      ...(results.data.total_results === undefined ? {} : { total: results.data.total_results }),
    };
  };

  return {
    name: "catalogue",

    forgetAnswers: () => {
      said.clear();
    },

    forgetAnswersAbout: (externalId, kind) => {
      const about = `/${kind}/${externalId}`;

      said.forgetWhere(
        (at) => at === about || at.startsWith(`${about}/`) || at.startsWith(`${about}?`),
      );
    },

    describe: async (facts) => {
      /**
       * Reads which of the catalogue's episodes a file is, where its programme follows another of
       * the catalogue's orders.
       *
       * @param asking - The credential to ask with.
       * @param groupId - The order.
       * @param episode - The file's episode, in that order.
       * @returns The catalogue's own season and episode for each it holds, or nothing.
       */
      const readOrdered = async (asking: string, groupId: string, episode: number) => {
        const read = EpisodeGroupSchema.safeParse(
          await request(`/tv/episode_group/${encodeURIComponent(groupId)}`, asking, {}),
        );

        return read.success
          ? placeInEpisodeOrder(
              read.data.groups.map((part) => ({
                order: part.order,
                episodes: part.episodes
                  .toSorted((left, right) => left.order - right.order)
                  .map((one) => ({ season: one.season_number, episode: one.episode_number })),
              })),
              facts.episode?.seasonNumber ?? 1,
              episode,
              facts.episode?.episodeNumberEnd ?? null,
            )
          : null;
      };

      const inLanguage = (path: string, key: string, query: Record<string, string>) =>
        request(
          path,
          key,
          facts.language === undefined || path.startsWith("/search") || path.startsWith("/find")
            ? query
            : { ...query, language: facts.language },
        );

      const key = await readKey();

      if (key === null || key === "") {
        return null;
      }

      const wantsTrailers = await readWantsTrailers();
      const appended = wantsTrailers ? APPENDED_WITH_VIDEOS : APPENDED;

      const episodeNumber = facts.episode?.episodeNumber ?? null;
      const airDate = facts.episode?.airDate ?? null;
      const seriesTitle = facts.episode?.seriesTitle ?? null;
      const isEpisode = episodeNumber !== null || seriesTitle !== null || airDate !== null;
      const kind = isEpisode ? "tv" : "movie";
      const given = isEpisode ? seriesTitle : (facts.title ?? null);
      const isAlreadyRead = isEpisode
        ? facts.episode?.seriesYear !== undefined
        : facts.year !== undefined;
      const wanted =
        given !== null && isAlreadyRead
          ? { name: given, year: null }
          : parseName(
              isEpisode
                ? (seriesTitle ?? facts.title ?? "")
                : (facts.title ?? nameOfFile(facts.path)),
            );
      const searchTitle = wanted.name;
      const searchYear = isEpisode
        ? (facts.episode?.seriesYear ?? wanted.year)
        : (facts.year ?? wanted.year);

      /**
       * Finds the episode of a programme that aired on a day, for a file named by its air date
       * rather than its number, as Jellyfin matches a daily show. The season its folder names is
       * read first, then the few others that had begun by then, latest first, since a long-running
       * daily show has dozens, and last a few that do not say when they began.
       *
       * @param detail - The programme's own record.
       * @param day - The day, as `YYYY-MM-DD`.
       * @param named - The season the file's folder names, if it is in one.
       * @returns The season it is in and the episode, or null where none aired that day.
       */
      const episodeAiredOn = async (
        detail: z.infer<typeof DetailResponseSchema>,
        day: string,
        named: number | null,
      ) => {
        const others = detail.seasons.filter(
          (one) => one.season_number > 0 && one.season_number !== named,
        );
        const begun = [
          ...detail.seasons.filter((one) => one.season_number === named),
          ...others
            .flatMap((one) =>
              one.air_date === null || one.air_date === undefined || one.air_date > day
                ? []
                : [{ ...one, air_date: one.air_date }],
            )
            .toSorted((left, right) => right.air_date.localeCompare(left.air_date))
            .slice(0, SEASONS_READ_FOR_A_DATE),
          ...others
            .filter((one) => one.air_date === null || one.air_date === undefined)
            .slice(0, SEASONS_READ_FOR_A_DATE),
        ];

        for (const candidate of begun) {
          const read = SeasonResponseSchema.safeParse(
            await inLanguage(
              `/tv/${detail.id.toString()}/season/${candidate.season_number.toString()}`,
              key,
              {},
            ),
          );
          const aired = read.success
            ? read.data.episodes.find((one) => one.air_date === day)
            : undefined;

          if (aired !== undefined) {
            return { seasonNumber: candidate.season_number, episode: aired };
          }
        }

        return null;
      };

      /**
       * Turns a catalogue entry into the metadata Valence stores, taking only the fields it has a use for
       * and building full addresses for the artwork, the title's lettering among it, so a title arrives
       * drawn as it will stay rather than waiting on the logos to be fetched after the scan.
       *
       * An episode is looked up by its number within the programme, and never checked against the
       * title its file gives: a file's title is whatever a release called it, and the programme and
       * the number are what say which episode it is. One named by its air date is looked up by that
       * day, and the season and number it turns out to have are handed back with it. A season
       * somebody said is another entry's is looked up there instead, while the programme it belongs
       * to stays this one.
       *
       * @param detail - The catalogue's own record.
       * @returns The metadata to store against the file.
       */
      const describeFrom = async (
        detail: z.infer<typeof DetailResponseSchema>,
      ): Promise<Metadata | null> => {
        const cast: CastMember[] =
          detail.credits?.cast.slice(0, CAST_STORED).map((member) => ({
            personId: member.id ?? null,
            name: member.name,
            role: member.character ?? "",
            imageUrl: imageUrl(imageBaseUrl, member.profile_path, "w185"),
          })) ?? [];

        const poster = imageUrl(imageBaseUrl, detail.poster_path, "w500");

        const borrowed = facts.borrowed ?? [];
        const source =
          borrowed.find((one) => one.seasonNumber === facts.episode?.seasonNumber) ?? null;
        const ordered =
          source !== null || facts.episodeOrder === undefined || episodeNumber === null
            ? null
            : await readOrdered(key, facts.episodeOrder, episodeNumber);
        const seasonAsked =
          source?.externalSeason ?? ordered?.[0]?.season ?? facts.episode?.seasonNumber ?? 1;
        const borrowedCounts = isEpisode
          ? await Promise.all(
              borrowed.map(async (one) => {
                const listed = SeasonResponseSchema.safeParse(
                  await inLanguage(
                    `/tv/${one.externalId}/season/${one.externalSeason.toString()}`,
                    key,
                    {},
                  ),
                );

                return listed.success ? listed.data.episodes.length : 0;
              }),
            )
          : [];
        const numbersAsked =
          ordered === null
            ? episodeNumber === null
              ? []
              : episodeNumbersOf(episodeNumber, facts.episode?.episodeNumberEnd ?? null)
            : ordered.filter((one) => one.season === seasonAsked).map((one) => one.episode);

        const [season, lettering] = await Promise.all([
          episodeNumber !== null
            ? inLanguage(
                `/tv/${source?.externalId ?? detail.id.toString()}/season/${seasonAsked.toString()}`,
                key,
                {},
              ).then((answer) => SeasonResponseSchema.safeParse(answer))
            : null,
          pickTheLogo(detail.id.toString(), isEpisode, key, facts.language).catch(() => null),
        ]);
        const logo = lettering === null ? null : imageUrl(imageBaseUrl, lettering, "original");

        const dated =
          isEpisode && episodeNumber === null && airDate !== null
            ? await episodeAiredOn(detail, airDate, facts.episode?.seasonNumber ?? null)
            : null;
        const covered =
          season?.success === true && episodeNumber !== null
            ? numbersAsked.flatMap(
                (number) => season.data.episodes.find((one) => one.episode_number === number) ?? [],
              )
            : dated === null
              ? []
              : [dated.episode];
        const episode = covered[0] ?? null;
        const joined = (said: (string | undefined)[]): string | null => {
          const kept = said.filter((one): one is string => one !== undefined && one !== "");

          return kept.length === 0 ? null : kept.join(" / ");
        };

        const knownEpisodeTitle = facts.episode?.episodeTitle ?? null;
        const catalogueEpisodeName = joined(covered.map((one) => one.name));

        const still = episode === null ? null : imageUrl(imageBaseUrl, episode.still_path, "w780");
        const backdrop = still ?? imageUrl(imageBaseUrl, detail.backdrop_path, "w1280");

        const certificates = readCertifications(detail);
        const advice = readContentAdvice(detail);
        const trailerKey = wantsTrailers ? youTubeTrailerIn(detail) : null;

        const seriesName = detail.title ?? detail.name ?? searchTitle;
        const episodeName = catalogueEpisodeName ?? knownEpisodeTitle;

        const overview = joined(covered.map((one) => one.overview)) ?? detail.overview;
        const originalTitle = detail.original_title ?? detail.original_name;
        const studios = detail.production_companies.map((company) => company.name);
        const networks = detail.networks.map((network) => network.name);
        const tvdbId = detail.external_ids?.tvdb_id ?? null;
        const crew = isEpisode ? covered.flatMap((one) => one.crew) : (detail.credits?.crew ?? []);
        const directors = namesOfJobs(crew, DIRECTING);
        const writers = namesOfJobs(crew, WRITING);
        const creators = isEpisode ? [] : detail.created_by.map((one) => one.name);
        const countries = [
          ...new Set([
            ...detail.production_countries.map((one) => one.iso_3166_1),
            ...detail.origin_country,
          ]),
        ];
        const guestStars: CastMember[] = covered
          .flatMap((one) => one.guest_stars)
          .slice(0, CAST_STORED)
          .map((member) => ({
            personId: member.id ?? null,
            name: member.name,
            role: member.character ?? "",
            imageUrl: imageUrl(imageBaseUrl, member.profile_path, "w185"),
          }));

        return {
          title: isEpisode ? (episodeName ?? facts.title ?? seriesName) : seriesName,
          ...(isEpisode ? { seriesTitle: seriesName } : {}),
          year: readYear(detail.release_date ?? detail.first_air_date),
          externalId: detail.id.toString(),
          ...(originalTitle === undefined || originalTitle === "" ? {} : { originalTitle }),
          ...(studios.length === 0 ? {} : { studios }),
          ...(networks.length === 0 ? {} : { networks }),
          ...(tvdbId === null ? {} : { tvdbId: tvdbId.toString() }),
          ...(episode?.id === undefined ? {} : { catalogueEpisodeId: episode.id.toString() }),
          ...(overview === undefined || overview === "" ? {} : { overview }),
          ...(detail.tagline === undefined || detail.tagline === ""
            ? {}
            : { tagline: detail.tagline }),
          ...(detail.genres.length === 0
            ? {}
            : { genres: detail.genres.map((genre) => genre.name) }),
          ...(cast.length === 0 ? {} : { cast }),
          ...(guestStars.length === 0 ? {} : { guestStars }),
          ...(isEpisode && detail.seasons.length > 0
            ? {
                episodeTotal:
                  detail.seasons
                    .filter(
                      (one) =>
                        one.season_number > 0 &&
                        !borrowed.some((taken) => taken.seasonNumber === one.season_number),
                    )
                    .reduce((sum, one) => sum + one.episode_count, 0) +
                  borrowed.reduce(
                    (sum, one, at) =>
                      one.seasonNumber > 0 ? sum + (borrowedCounts[at] ?? 0) : sum,
                    0,
                  ),
              }
            : {}),
          ...(directors.length === 0 ? {} : { directors }),
          ...(writers.length === 0 ? {} : { writers }),
          ...(creators.length === 0 ? {} : { creators }),
          ...(countries.length === 0 ? {} : { countries }),
          ...(detail.original_language === undefined || detail.original_language === ""
            ? {}
            : { originalLanguage: detail.original_language }),
          ...(detail.vote_average === undefined ? {} : { rating: detail.vote_average }),
          ...(Object.keys(certificates).length === 0 ? {} : { certifications: certificates }),
          ...(Object.keys(advice).length === 0 ? {} : { contentAdvice: advice }),
          ...(poster === null ? {} : { posterUrl: poster }),
          ...(backdrop === null ? {} : { backdropUrl: backdrop }),
          ...(logo === null ? {} : { logoUrl: logo }),
          ...(trailerKey === null ? {} : { trailerKey }),
          ...releaseFactsOf(detail, episode?.air_date ?? null),
          ...(dated === null
            ? {}
            : { seasonNumber: dated.seasonNumber, episodeNumber: dated.episode.episode_number }),
        };
      };

      /**
       * Reads one catalogue entry in full by its identifier and describes the file from it.
       *
       * @param id - The entry's identifier.
       * @param asKind - Whether it is a film or a programme.
       * @param mustAgree - Whether the entry's title has to agree with the file's, as it must for
       *   an identifier remembered from before, which may have been read as the other kind.
       * @returns The metadata, or nothing where the catalogue would not say or does not agree.
       */
      const describeById = async (
        id: string,
        asKind: "tv" | "movie",
        mustAgree = false,
      ): Promise<Metadata | null> => {
        const detail = DetailResponseSchema.safeParse(
          await inLanguage(`/${asKind}/${id}`, key, { append_to_response: appended }),
        );

        if (!detail.success) {
          return null;
        }

        const {
          title,
          name,
          original_title: originalTitle,
          original_name: originalName,
        } = detail.data;

        return mustAgree && !titlesAgree(searchTitle, [title, name, originalTitle, originalName])
          ? null
          : describeFrom(detail.data);
      };

      /**
       * Finds the catalogue's own identifier for one another catalogue gave the file or its folder.
       *
       * @param id - The other catalogue's identifier.
       * @param source - Which catalogue it is from.
       * @returns The identifier, or nothing where the catalogue does not know it.
       */
      const findById = async (
        id: string,
        source: "imdb_id" | "tvdb_id",
      ): Promise<string | null> => {
        const found = FindResponseSchema.safeParse(
          await inLanguage(`/find/${id}`, key, { external_source: source }),
        );
        const results = found.success
          ? isEpisode
            ? found.data.tv_results
            : found.data.movie_results
          : [];

        return results[0]?.id.toString() ?? null;
      };

      const known = facts.knownExternalId ?? null;

      if (known !== null && known !== "") {
        const described = await describeById(known, facts.knownExternalKind ?? kind);

        if (described !== null) {
          return described;
        }
      }

      const named = facts.ids ?? { tmdb: null, imdb: null, tvdb: null };
      const fromNames =
        named.tmdb ??
        (named.imdb === null ? null : await findById(named.imdb, "imdb_id")) ??
        (named.tvdb === null ? null : await findById(named.tvdb, "tvdb_id"));
      const remembered = facts.rememberedExternalId ?? null;

      for (const [id, mustAgree] of [
        [fromNames, false],
        [remembered, true],
      ] as const) {
        if (id !== null && id !== "") {
          const described = await describeById(id, kind, mustAgree);

          if (described !== null) {
            return described;
          }
        }
      }

      /**
       * Searches the catalogue for the file's title, filtered to its year where it has one.
       *
       * @param withYear - Whether to filter by the year.
       * @returns What the catalogue offered, or nothing where it would not answer.
       */
      const search = async (withYear: boolean): Promise<SearchResult[] | null> => {
        const searched = await inLanguage(isEpisode ? "/search/tv" : "/search/movie", key, {
          query: searchNameOf(searchTitle),
          ...(withYear && searchYear !== null
            ? isEpisode
              ? { first_air_date_year: searchYear.toString() }
              : { year: searchYear.toString() }
            : {}),
        });

        if (searched === null) {
          return null;
        }

        const results = SearchResponseSchema.safeParse(searched);

        return results.success ? results.data.results : [];
      };

      const filtered = await search(true);

      if (filtered === null) {
        return null;
      }

      const candidates =
        filtered.length === 0 && searchYear !== null ? ((await search(false)) ?? []) : filtered;
      const shortlist = bestMatches(candidates, searchTitle, searchYear);

      /**
       * Asks the catalogue how long each tied entry runs, so the file's own length can settle which
       * of them it is.
       *
       * Asked with the same extras the chosen entry is read with, so the one that wins is already
       * remembered by the time it is read in full.
       *
       * @param entries - The entries that tied.
       * @returns The one whose runtime is closest, or nothing where none gave one.
       */
      const settleByRuntime = async (
        entries: readonly SearchResult[],
      ): Promise<SearchResult | undefined> => {
        const timed = await Promise.all(
          entries.map(async (entry) => {
            const asked = await inLanguage(`/movie/${entry.id.toString()}`, key, {
              append_to_response: appended,
            });
            const parsed = TitleResponseSchema.safeParse(asked);

            return {
              entry,
              runtimeMinutes: parsed.success ? (parsed.data.runtime ?? null) : null,
            };
          }),
        );

        return closestToRuntime(timed, facts.probe.durationSeconds / SECONDS_IN_MINUTE);
      };

      /**
       * Settles which programme a folder is by what is on disk: the first of the entries, tied best
       * and then every other whose title matches, that has the furthest season and episode the
       * folder holds. A folder named without a year is the case this exists for: several
       * programmes share the name, and the catalogue's own order would pick whichever is most
       * popular whatever the folder holds.
       *
       * Asked with the same extras the chosen entry is read with, so the one that wins is already
       * remembered by the time it is read in full.
       *
       * @param reach - The furthest season on disk, and the furthest episode in it.
       * @returns The entry that reaches it, or nothing where none does or none is in doubt.
       */
      const settleBySeasons = async (reach: SeriesReach): Promise<SearchResult | undefined> => {
        const titled = titledMatches(candidates, searchTitle, searchYear);
        const inDoubt = [
          ...shortlist,
          ...titled.filter((entry) => !shortlist.includes(entry)),
        ].slice(0, SEASON_CHECKS);

        if (inDoubt.length < 2) {
          return undefined;
        }

        for (const entry of inDoubt) {
          const detail = DetailResponseSchema.safeParse(
            await inLanguage(`/tv/${entry.id.toString()}`, key, { append_to_response: appended }),
          );

          if (detail.success && reachesEpisode(detail.data.seasons, reach)) {
            return entry;
          }
        }

        return undefined;
      };

      const reach = facts.episode?.seriesReach ?? null;
      const first = isEpisode
        ? ((reach === null ? undefined : await settleBySeasons(reach)) ?? shortlist[0])
        : shortlist.length > 1
          ? ((await settleByRuntime(shortlist)) ?? shortlist[0])
          : shortlist[0];

      if (first === undefined) {
        return null;
      }

      const detailed = await inLanguage(
        `${isEpisode ? "/tv" : "/movie"}/${first.id.toString()}`,
        key,
        { append_to_response: appended },
      );

      const detail = DetailResponseSchema.safeParse(detailed);

      if (!detail.success) {
        return {
          title: first.title ?? first.name ?? searchTitle,
          year: readYear(first.release_date ?? first.first_air_date),
          externalId: first.id.toString(),
        };
      }

      return describeFrom(detail.data);
    },

    readPerson: async (personId) => {
      const key = await readKey();

      if (key === null || key === "") {
        return null;
      }

      const found = PersonResponseSchema.safeParse(
        await request(`/person/${personId.toString()}`, key, {
          append_to_response: "external_ids,images",
        }),
      );

      if (!found.success) {
        return null;
      }

      const said = found.data;

      return {
        id: said.id,
        name: said.name,
        portraitUrl: imageUrl(imageBaseUrl, said.profile_path, "w300"),
        portraits: [
          ...new Set(
            [
              said.profile_path,
              ...(said.images?.profiles ?? []).map((one) => one.file_path),
            ].flatMap((path) => {
              const url = imageUrl(imageBaseUrl, path, "w500");

              return url === null ? [] : [url];
            }),
          ),
        ].slice(0, MOST_PORTRAITS),
        biography: said.biography === undefined || said.biography === "" ? null : said.biography,
        bornOn: said.birthday ?? null,
        bornIn: said.place_of_birth ?? null,
        diedOn: said.deathday ?? null,
        knownFor: said.known_for_department ?? null,
        gender:
          said.gender === undefined || said.gender === null ? null : (GENDERS[said.gender] ?? null),
        alsoKnownAs: (said.also_known_as ?? [])
          .map((name) => name.trim())
          .filter((name) => IN_LATIN_LETTERS.test(name))
          .slice(0, MOST_OTHER_NAMES),
        instagram: said.external_ids?.instagram_id ?? null,
      };
    },

    readPersonWork: async (personId) => {
      const key = await readKey();
      const nothing = { titles: [], timeline: [] };

      if (key === null || key === "") {
        return nothing;
      }

      const found = PersonWorkResponseSchema.safeParse(
        await request(`/person/${personId.toString()}/combined_credits`, key, {}),
      );

      if (!found.success) {
        return nothing;
      }

      const theirs = [...found.data.cast, ...found.data.crew].filter(
        (entry) =>
          (entry.media_type === "movie" || entry.media_type === "tv") &&
          !entry.genre_ids.some((genre) => NOT_THEIR_WORK_GENRES.has(genre)),
      );
      const firstOfEach = [
        ...new Map(
          [...theirs]
            .reverse()
            .map((entry) => [`${entry.media_type ?? ""}:${entry.id.toString()}`, entry]),
        ).values(),
      ];
      const kindOf = (entry: { media_type?: string | undefined }) =>
        entry.media_type === "tv" ? ("tv" as const) : ("movie" as const);
      const dateOf = (entry: {
        release_date?: string | undefined;
        first_air_date?: string | undefined;
      }) => entry.release_date ?? entry.first_air_date ?? "";

      return {
        titles: firstOfEach
          .filter(
            (entry) =>
              entry.poster_path !== null &&
              entry.poster_path !== undefined &&
              (entry.episode_count ?? FEWEST_EPISODES_OF_THEIR_WORK) >=
                FEWEST_EPISODES_OF_THEIR_WORK,
          )
          .sort((one, other) => (other.popularity ?? 0) - (one.popularity ?? 0))
          .slice(0, MOST_OF_A_PERSONS_WORK)
          .map((entry) => matchOf(entry, kindOf(entry), "", imageBaseUrl)),
        timeline: firstOfEach
          .sort((one, other) => dateOf(other).localeCompare(dateOf(one)))
          .slice(0, MOST_OF_A_PERSONS_TIMELINE)
          .map((entry) => ({
            ...matchOf(entry, kindOf(entry), "", imageBaseUrl),
            role:
              entry.character === undefined || entry.character === null || entry.character === ""
                ? (entry.job ?? null)
                : entry.character,
            episodeCount: entry.episode_count ?? null,
          })),
      };
    },

    readSimilarTitles: async (externalId, kind) => {
      const key = await readKey();

      if (key === null || key === "") {
        return [];
      }

      const found = SearchResponseSchema.safeParse(
        await request(`/${kind}/${externalId}/recommendations`, key, {}),
      );

      return found.success
        ? found.data.results
            .filter((entry) => entry.poster_path !== null && entry.poster_path !== undefined)
            .map((entry) => matchOf(entry, kind, "", imageBaseUrl))
        : [];
    },

    readLogoUrl: async ({ externalId, isSeries }) => {
      const key = await readKey();

      if (key === null || key === "") {
        return null;
      }

      const chosen = await pickTheLogo(externalId, isSeries, key);

      return chosen === null ? null : imageUrl(imageBaseUrl, chosen, "original");
    },

    readLikeness: async (externalId, kind) => {
      const key = await readKey();

      if (key === null || key === "") {
        return null;
      }

      const appended = (await readWantsTrailers()) ? APPENDED_WITH_VIDEOS : APPENDED;
      const answer = await request(`/${kind === "series" ? "tv" : "movie"}/${externalId}`, key, {
        append_to_response: appended,
      });

      return answer === null ? null : likenessIn(answer);
    },

    readOwnArtwork: async ({ externalId, isSeries }) => {
      const key = await readKey();

      if (key === null || key === "") {
        return null;
      }

      const appended = (await readWantsTrailers()) ? APPENDED_WITH_VIDEOS : APPENDED;
      const detail = DetailResponseSchema.pick({
        poster_path: true,
        backdrop_path: true,
      }).safeParse(
        await request(`/${isSeries ? "tv" : "movie"}/${externalId}`, key, {
          append_to_response: appended,
        }),
      );

      if (!detail.success) {
        return null;
      }

      const logo = await pickTheLogo(externalId, isSeries, key);
      const picture = (path: string | null | undefined, kept: string, shown: string) => {
        const url = imageUrl(imageBaseUrl, path, kept);
        const previewUrl = imageUrl(imageBaseUrl, path, shown);

        return url === null || previewUrl === null ? null : { url, previewUrl };
      };

      return {
        poster: picture(detail.data.poster_path, "w500", "w342"),
        backdrop: picture(detail.data.backdrop_path, "w1280", "w780"),
        logo: picture(logo, "original", "w500"),
      };
    },

    readArtworkOptions: async ({ externalId, isSeries }) => {
      const key = await readKey();

      if (key === null || key === "") {
        return null;
      }

      const images = ImagesResponseSchema.safeParse(
        await request(`/${isSeries ? "tv" : "movie"}/${externalId}/images`, key, {}),
      );

      if (!images.success) {
        return null;
      }

      return {
        poster: artworkOptionsOf(images.data.posters, "poster", imageBaseUrl),
        backdrop: artworkOptionsOf(images.data.backdrops, "backdrop", imageBaseUrl),
        logo: artworkOptionsOf(images.data.logos, "logo", imageBaseUrl),
      };
    },

    readPartArtwork: async ({ externalId, season, episode }) => {
      const key = await readKey();

      if (key === null || key === "") {
        return null;
      }

      const images = ImagesResponseSchema.safeParse(
        await request(
          episode === null
            ? `/tv/${externalId}/season/${season.toString()}/images`
            : `/tv/${externalId}/season/${season.toString()}/episode/${episode.toString()}/images`,
          key,
          {},
        ),
      );

      if (!images.success) {
        return null;
      }

      return episode === null
        ? artworkOptionsOf(images.data.posters, "poster", imageBaseUrl)
        : artworkOptionsOf(images.data.stills, "backdrop", imageBaseUrl);
    },

    search: async (query, kind) => (await searchPages({ query, kind, page: 1 })).matches,

    searchPages,

    findByImdbId: async (imdbId, kind) => {
      const key = await readKey();

      if (key === null || key === "") {
        return null;
      }

      const found = FindResponseSchema.safeParse(
        await request(`/find/${imdbId}`, key, { external_source: "imdb_id" }),
      );
      const results = found.success
        ? kind === "tv"
          ? found.data.tv_results
          : found.data.movie_results
        : [];

      return results[0]?.id.toString() ?? null;
    },

    searchPeople: async (name) => {
      const key = await readKey();

      if (key === null || key === "" || name.trim() === "") {
        return [];
      }

      const found = PeopleResponseSchema.safeParse(
        await request("/search/person", key, { query: name.trim(), include_adult: "false" }),
      );

      return found.success
        ? found.data.results.slice(0, MOST_PEOPLE_FOUND).map((person) => ({
            personId: person.id,
            name: person.name,
            imageUrl: imageUrl(imageBaseUrl, person.profile_path, "w185"),
            knownFor:
              person.known_for
                .map((work) => work.title ?? work.name)
                .filter((work) => work !== undefined)
                .slice(0, 2)
                .join(", ") || null,
          }))
        : [];
    },

    findByTvdbId: async (tvdbId, kind) => {
      const key = await readKey();

      if (key === null || key === "") {
        return null;
      }

      const found = FindResponseSchema.safeParse(
        await request(`/find/${tvdbId}`, key, { external_source: "tvdb_id" }),
      );
      const results = found.success
        ? kind === "tv"
          ? found.data.tv_results
          : found.data.movie_results
        : [];

      return results[0]?.id.toString() ?? null;
    },

    browse: async ({ list, kind, page, studio, filters = {} }) => {
      const key = await readKey();

      if (key === null || key === "") {
        return { matches: [], hasMore: false };
      }

      const isNarrowed =
        filters.genre !== undefined ||
        filters.yearFrom !== undefined ||
        filters.yearTo !== undefined ||
        filters.minRating !== undefined;

      const asked =
        studio === null && !isNarrowed
          ? { path: LIST_PATHS[list][kind], query: {} }
          : {
              path: `/discover/${kind}`,
              query: {
                ...(studio === null ? {} : { with_companies: studio }),
                ...discoverParameters(list, kind, filters, new Date().toISOString().slice(0, 10)),
              },
            };

      const results = SearchResponseSchema.safeParse(
        await request(asked.path, key, { ...asked.query, page: page.toString() }),
      );

      if (!results.success) {
        return { matches: [], hasMore: false };
      }

      return {
        matches: results.data.results.map((entry) => matchOf(entry, kind, "", imageBaseUrl)),
        hasMore: page < results.data.total_pages,
      };
    },

    genres: async (kind) => {
      const key = await readKey();

      if (key === null || key === "") {
        return [];
      }

      const listed = GenreListSchema.safeParse(await request(`/genre/${kind}/list`, key, {}));

      return listed.success
        ? listed.data.genres.map((genre) => ({ id: genre.id.toString(), name: genre.name }))
        : [];
    },

    studios: async () => {
      const key = await readKey();

      if (key === null || key === "") {
        return [];
      }

      const answers = await Promise.all(
        STUDIO_IDS.map(async (id) => {
          const company = CompanyResponseSchema.safeParse(
            await request(`/company/${id.toString()}`, key, {}),
          );

          return company.success
            ? {
                id: company.data.id.toString(),
                name: company.data.name,
                logoUrl: imageUrl(imageBaseUrl, company.data.logo_path, STUDIO_LOGO),
                lightLogoUrl: imageUrl(imageBaseUrl, company.data.logo_path, STUDIO_LOGO),
              }
            : null;
        }),
      );

      return answers
        .filter((studio) => studio !== null)
        .filter((studio) => studio.logoUrl !== null);
    },

    describeTitle: async (externalId, kind) => {
      const key = await readKey();

      if (key === null || key === "") {
        return null;
      }

      const wantsTrailers = await readWantsTrailers();
      const answer = await request(`/${kind}/${externalId}`, key, {
        append_to_response: `credits,external_ids,${kind === "movie" ? "release_dates" : "content_ratings"}${
          wantsTrailers ? ",videos" : ""
        }`,
      });
      const detail = TitleResponseSchema.safeParse(answer);

      if (!detail.success) {
        return null;
      }

      const filmed = DetailResponseSchema.pick({ videos: true }).safeParse(answer);
      const found = detail.data;
      const runtime = found.runtime ?? found.episode_run_time[0] ?? 0;
      const released = releaseFactsOf(found, null);

      return {
        title: found.title ?? found.name ?? "",
        year: readYear(found.release_date ?? found.first_air_date),
        overview: found.overview === undefined || found.overview === "" ? null : found.overview,
        posterUrl: imageUrl(imageBaseUrl, found.poster_path, "w342"),
        backdropUrl: imageUrl(imageBaseUrl, found.backdrop_path, "w1280"),
        genres: found.genres.map((genre) => genre.name),
        runtimeMinutes: runtime > 0 ? runtime : null,
        cast: (found.credits?.cast ?? []).slice(0, CAST_DESCRIBED).map((member) => ({
          personId: member.id ?? null,
          name: member.name,
          role: member.character === undefined || member.character === "" ? null : member.character,
          photoUrl: imageUrl(imageBaseUrl, member.profile_path, "w185"),
        })),
        trailerKey:
          wantsTrailers && filmed.success ? youTubeTrailerIn({ videos: filmed.data.videos }) : null,
        rating:
          found.vote_average === undefined || found.vote_average <= 0 ? null : found.vote_average,
        certifications: readCertifications(found),
        originalTitle: found.original_title ?? found.original_name ?? null,
        tagline: found.tagline === undefined || found.tagline === "" ? null : found.tagline,
        releaseDate: released.releaseDate ?? null,
        status: released.status ?? null,
        studios: found.production_companies.map((company) => company.name),
        networks: found.networks.map((network) => network.name),
        imdbId: released.imdbId ?? null,
        tvdbId: found.external_ids?.tvdb_id?.toString() ?? null,
        originalLanguage: found.original_language ?? null,
        countries: [
          ...new Set([
            ...found.production_countries.map((one) => one.iso_3166_1),
            ...found.origin_country,
          ]),
        ],
        creators: found.created_by.map((one) => one.name),
        directors: namesOfJobs(found.credits?.crew ?? [], DIRECTING),
        writers: namesOfJobs(found.credits?.crew ?? [], WRITING),
      };
    },

    describeForRequest: async (externalId, kind) => {
      const key = await readKey();

      if (key === null || key === "") {
        return null;
      }

      const detail = await request(`/${kind}/${externalId}`, key, {
        append_to_response:
          kind === "movie" ? "release_dates,alternative_titles" : "alternative_titles,external_ids",
      });
      const listed =
        kind === "movie"
          ? { seasons: [] }
          : (DetailResponseSchema.pick({ seasons: true }).safeParse(detail).data ?? {
              seasons: [],
            });
      const seasons = await Promise.all(
        listed.seasons.map((season) =>
          request(`/tv/${externalId}/season/${season.season_number.toString()}`, key, {}),
        ),
      );

      return readRequestCatalogue(detail, seasons, (path) => imageUrl(imageBaseUrl, path, "w342"));
    },

    readEpisodeGroups: async (externalId) => {
      const key = await readKey();

      if (key === null || key === "") {
        return [];
      }

      const listed = EpisodeGroupListSchema.safeParse(
        await request(`/tv/${externalId}/episode_groups`, key, {}),
      );
      const groups = await Promise.all(
        (listed.success ? listed.data.results : [])
          .slice(0, MOST_EPISODE_GROUPS)
          .map(async (group) => {
            const read = EpisodeGroupSchema.safeParse(
              await request(`/tv/episode_group/${encodeURIComponent(group.id)}`, key, {}),
            );

            return read.success
              ? [
                  {
                    id: group.id,
                    name: group.name,
                    type: group.type,
                    groups: read.data.groups
                      .toSorted((left, right) => left.order - right.order)
                      .map((part) => ({
                        name: part.name,
                        episodes: part.episodes
                          .toSorted((left, right) => left.order - right.order)
                          .map((episode) => ({
                            season: episode.season_number,
                            episode: episode.episode_number,
                          })),
                      })),
                  },
                ]
              : [];
          }),
      );

      return groups.flat();
    },

    seriesOfTvdbId: async (tvdbId) => {
      const key = await readKey();

      if (key === null || key === "") {
        return null;
      }

      const found = FindResponseSchema.safeParse(
        await request(`/find/${tvdbId.toString()}`, key, { external_source: "tvdb_id" }),
      );

      return found.success ? (found.data.tv_results[0]?.id ?? null) : null;
    },

    describeNextEpisode: async (externalId) => {
      const key = await readKey();

      if (key === null || key === "") {
        return null;
      }

      const detail = DetailResponseSchema.safeParse(await request(`/tv/${externalId}`, key, {}));
      const next = detail.success ? (detail.data.next_episode_to_air ?? null) : null;

      return next === null ||
        next.air_date === undefined ||
        next.air_date === null ||
        next.air_date === ""
        ? null
        : {
            seasonNumber: next.season_number,
            episodeNumber: next.episode_number,
            title:
              next.name === undefined || next.name === ""
                ? t("server.library.catalogueMetadataProvider.episodeEpisodeNumber", {
                    episode_number: next.episode_number.toString(),
                  })
                : next.name,
            airDate: next.air_date,
          };
    },

    describeAiringSeason: async (externalId) => {
      const key = await readKey();

      if (key === null || key === "") {
        return null;
      }

      const detail = DetailResponseSchema.safeParse(await request(`/tv/${externalId}`, key, {}));
      const marker = detail.success
        ? (detail.data.next_episode_to_air ?? detail.data.last_episode_to_air ?? null)
        : null;

      if (marker === null || marker.season_number < 1) {
        return null;
      }

      const listed = SeasonResponseSchema.safeParse(
        await request(`/tv/${externalId}/season/${marker.season_number.toString()}`, key, {}),
      );

      return !listed.success
        ? null
        : {
            seasonNumber: marker.season_number,
            episodes: listed.data.episodes.flatMap((episode) =>
              episode.air_date === undefined || episode.air_date === null || episode.air_date === ""
                ? []
                : [
                    {
                      episodeNumber: episode.episode_number,
                      title:
                        episode.name === undefined || episode.name === ""
                          ? t("server.library.catalogueMetadataProvider.episodeEpisodeNumber", {
                              episode_number: episode.episode_number.toString(),
                            })
                          : episode.name,
                      airDate: episode.air_date,
                      stillUrl: imageUrl(imageBaseUrl, episode.still_path, "w780"),
                    },
                  ],
            ),
          };
    },

    describeSeries: async (externalId, order, borrowed = []) => {
      const key = await readKey();

      if (key === null || key === "") {
        return null;
      }

      const episodesOf = (listed: z.infer<typeof SeasonResponseSchema>["episodes"]) =>
        listed.map((episode) => ({
          episodeNumber: episode.episode_number,
          title:
            episode.name === undefined || episode.name === ""
              ? t("server.library.catalogueMetadataProvider.episodeEpisodeNumber", {
                  episode_number: episode.episode_number.toString(),
                })
              : episode.name,
          stillUrl: imageUrl(imageBaseUrl, episode.still_path, "w780"),
          overview:
            episode.overview === undefined || episode.overview === "" ? null : episode.overview,
          airDate: episode.air_date ?? null,
        }));

      const detailed = await request(`/tv/${externalId}`, key, {});
      const detail = DetailResponseSchema.safeParse(detailed);

      if (!detail.success) {
        return null;
      }

      const posterOf = (seasonNumber: number) =>
        imageUrl(
          imageBaseUrl,
          detail.data.seasons.find((season) => season.season_number === seasonNumber)?.poster_path,
          "w342",
        );
      const grouped =
        order === undefined
          ? null
          : EpisodeGroupSchema.safeParse(
              await request(`/tv/episode_group/${encodeURIComponent(order)}`, key, {}),
            );
      const ordered =
        grouped === null || !grouped.success || grouped.data.groups.length === 0
          ? null
          : grouped.data.groups
              .toSorted((left, right) => left.order - right.order)
              .map((group) => {
                const episodes = group.episodes.toSorted((left, right) => left.order - right.order);

                return {
                  seasonNumber: group.order,
                  episodeCount: episodes.length,
                  name: group.name === "" ? null : group.name,
                  overview: null,
                  posterUrl: posterOf(episodes[0]?.season_number ?? group.order),
                  airDate: episodes[0]?.air_date ?? null,
                  episodes: episodes.map((episode, at) => ({
                    episodeNumber: at + 1,
                    title:
                      episode.name === undefined || episode.name === ""
                        ? t("server.library.catalogueMetadataProvider.episodeEpisodeNumber", {
                            episode_number: (at + 1).toString(),
                          })
                        : episode.name,
                    stillUrl: imageUrl(imageBaseUrl, episode.still_path, "w780"),
                    overview:
                      episode.overview === undefined || episode.overview === ""
                        ? null
                        : episode.overview,
                    airDate: episode.air_date ?? null,
                  })),
                };
              });
      const seasons =
        ordered ??
        (await Promise.all(
          detail.data.seasons.map(async (season) => {
            const listed = SeasonResponseSchema.safeParse(
              await request(`/tv/${externalId}/season/${season.season_number.toString()}`, key, {}),
            );

            return {
              seasonNumber: season.season_number,
              episodeCount: season.episode_count,
              name: season.name === undefined || season.name === "" ? null : season.name,
              overview:
                season.overview === undefined || season.overview === "" ? null : season.overview,
              posterUrl: imageUrl(imageBaseUrl, season.poster_path, "w342"),
              airDate: season.air_date ?? null,
              episodes: listed.success ? episodesOf(listed.data.episodes) : [],
            };
          }),
        ));
      const fromElsewhere = (
        await Promise.all(
          borrowed.map(async (one) => {
            const listed = SeasonResponseSchema.safeParse(
              await request(
                `/tv/${one.externalId}/season/${one.externalSeason.toString()}`,
                key,
                {},
              ),
            );

            return listed.success
              ? [
                  {
                    seasonNumber: one.seasonNumber,
                    episodeCount: listed.data.episodes.length,
                    name: null,
                    overview:
                      listed.data.overview === undefined || listed.data.overview === ""
                        ? null
                        : listed.data.overview,
                    posterUrl: imageUrl(imageBaseUrl, listed.data.poster_path, "w342"),
                    airDate: listed.data.air_date ?? null,
                    episodes: episodesOf(listed.data.episodes),
                  },
                ]
              : [];
          }),
        )
      ).flat();

      return {
        seasons: [
          ...seasons.filter(
            (season) => !fromElsewhere.some((one) => one.seasonNumber === season.seasonNumber),
          ),
          ...fromElsewhere,
        ].toSorted((left, right) => left.seasonNumber - right.seasonNumber),
        status:
          detail.data.status === undefined || detail.data.status === "" ? null : detail.data.status,
        overview:
          detail.data.overview === undefined || detail.data.overview === ""
            ? null
            : detail.data.overview,
      };
    },
  };
};

export type { Fetcher };

export { createCatalogueMetadataProvider, readYear, imageUrl, normalizeTitle, isAccessToken };
