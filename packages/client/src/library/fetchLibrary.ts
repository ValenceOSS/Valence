import type { CoverShape } from '@ValenceContracts/schemas/CoverShape';
import type { ArtistSeparators } from '@ValenceContracts/schemas/ArtistSeparators';
import type { Occasion } from '@ValenceContracts/constants/OCCASIONS';
import { artworkAddresses } from '@ValenceClient/library/artworkAddresses';
import { artworkRevisions } from '@ValenceClient/library/artworkRevisions';
import type { TitleField } from '@ValenceContracts/schemas/TitleEdit';
import type { HigherProfileAsks } from '@ValenceContracts/schemas/HigherProfileAsks';
import type { Fulfilment } from '@ValenceContracts/schemas/ArrApp';
import { SaidSchema } from '@ValenceI18n/SaidSchema';
import { readFromServerOrAbsent } from '@ValenceClient/query/readFromServerOrAbsent';
import { z } from 'zod';
import {
  LibrarySchema,
  MediaPageSchema,
  MediaDetailSchema,
  PreviewMomentSchema,
} from '@ValenceContracts/schemas/Library';
import type {
  Library,
  LibraryKind,
  MediaDetail,
  MediaPage,
  MediaSummary,
  PreviewMoment,
} from '@ValenceContracts/schemas/Library';
import { say } from '@ValenceI18n/say';
import { inGroupsOf } from '@ValenceCore/functions/inGroupsOf';
import { MOST_IDS_IN_AN_ADDRESS } from '@ValenceClient/query/MOST_IDS_IN_AN_ADDRESS';

const MOST_ON_A_PAGE = 200;

const LibraryListSchema = z.array(LibrarySchema);
const ErrorBodySchema = z.object({ error: z.string() });

const ScanStateSchema = z.enum(['queued', 'running', 'completed', 'failed', 'unknown']);
const ScanJobSchema = z.object({ jobId: z.string(), state: ScanStateSchema });
const ScanProgressSchema = z.object({
  jobId: z.string(),
  state: ScanStateSchema,
  phase: SaidSchema.nullable(),
  processed: z.number().int().nonnegative().nullable(),
  total: z.number().int().nonnegative().nullable(),
  item: z.string().nullable().default(null),
});

type ScanState = z.infer<typeof ScanStateSchema>;
type ScanJob = z.infer<typeof ScanJobSchema>;
type ScanProgress = z.infer<typeof ScanProgressSchema>;

type ListItemsOptions = {
  search?: string;
  kind?: 'films' | 'shows';
  genre?: string;
  genres?: readonly string[];
  decades?: readonly number[];
  occasions?: readonly Occasion[];
  audioLanguages?: readonly string[];
  audioCodecs?: readonly string[];
  audioChannels?: readonly number[];
  yearFrom?: number;
  yearTo?: number;
  minRating?: number;
  ids?: string[];
  order?: 'title' | 'newest' | 'rated' | 'yourRating';
  minYourStars?: number;
  withVersions?: boolean;
  withDetails?: boolean;
  showsOnce?: boolean;
  forHome?: boolean;
  limit?: number;
  offset?: number;
};

type CreateLibraryInput = {
  name: string;
  kind: LibraryKind;
  flavour?: string | null;
  path: string;
};

type UpdateLibraryInput = {
  kind?: 'shows' | 'anime' | 'books' | 'audiobooks';
  defaultAudioLanguage: string | null;
  filesAtOnce?: number | null;
  takesRequests?: boolean;
  requestProfileId?: string | null;
  requestPath?: string | null;
  keepsShowsTogether?: boolean;
  metadataLanguage?: string | null;
  usesOriginalTitle?: boolean;
  writesNfo?: boolean;
  looksUpArtwork?: boolean;
  splitsArtistsOn?: ArtistSeparators;
  measuresLoudness?: boolean;
  coverShape?: CoverShape;
  higherProfileAsks?: HigherProfileAsks;
  fulfilment?: Fulfilment | null;
};

/**
 * Reads every library on this server, with where each reads from and when it was last scanned.
 */
const fetchLibraries = async (): Promise<Library[]> => {
  const response = await fetch('/api/libraries', {
    headers: { accept: 'application/json' },
  });

  if (!response.ok) {
    throw new Error(`Libraries request failed with status ${response.status.toString()}`);
  }

  return LibraryListSchema.parse(await response.json());
};

/**
 * Adds a library root, surfacing the server's own message on failure — it is the side that checked
 * the path is a readable directory, and a generic status code would leave an operator guessing.
 *
 * @param input - What to call it, what kind it is, and where it lives.
 * @returns The library as created.
 */
const createLibrary = async (input: CreateLibraryInput): Promise<Library> => {
  const response = await fetch('/api/libraries', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(input),
  });

  if (!response.ok) {
    const parsed = ErrorBodySchema.safeParse(await response.json().catch(() => null));

    throw new Error(
      parsed.success
        ? parsed.data.error
        : `Library request failed with status ${response.status.toString()}`,
    );
  }

  return LibrarySchema.parse(await response.json());
};

/**
 * Changes a library's settings — the audio language to prefer, how many files to render at once.
 *
 * @param libraryId - The library to change.
 * @param input - The settings to apply.
 * @returns The library as it now stands.
 */
const updateLibrary = async (libraryId: string, input: UpdateLibraryInput): Promise<Library> => {
  const response = await fetch(`/api/libraries/${libraryId}`, {
    method: 'PATCH',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(input),
  });

  if (!response.ok) {
    const parsed = ErrorBodySchema.safeParse(await response.json().catch(() => null));

    throw new Error(
      parsed.success
        ? parsed.data.error
        : `Library request failed with status ${response.status.toString()}`,
    );
  }

  return LibrarySchema.parse(await response.json());
};

/**
 * Writes what is asked of a library's items as the query of its address.
 *
 * @param options - What to search for, what to narrow by, and which page to read.
 * @returns The query.
 */
const itemsQueryOf = ({
  search,
  kind,
  genre,
  genres,
  decades,
  occasions,
  audioLanguages,
  audioCodecs,
  audioChannels,
  yearFrom,
  yearTo,
  minRating,
  ids,
  order,
  minYourStars,
  withVersions = false,
  withDetails = false,
  showsOnce = false,
  forHome = false,
  limit = 60,
  offset = 0,
}: ListItemsOptions = {}): URLSearchParams => {
  const query = new URLSearchParams({ limit: String(limit), offset: String(offset) });

  if (search !== undefined && search.trim() !== '') {
    query.set('search', search.trim());
  }

  if (kind !== undefined) {
    query.set('kind', kind);
  }

  if (genre !== undefined && genre !== '') {
    query.set('genre', genre);
  }

  if (genres !== undefined && genres.length > 0) {
    query.set('genres', genres.join(','));
  }

  if (decades !== undefined && decades.length > 0) {
    query.set('decades', decades.join(','));
  }

  if (occasions !== undefined && occasions.length > 0) {
    query.set('occasions', occasions.join(','));
  }

  if (audioLanguages !== undefined && audioLanguages.length > 0) {
    query.set('audioLanguages', audioLanguages.join(','));
  }

  if (audioCodecs !== undefined && audioCodecs.length > 0) {
    query.set('audioCodecs', audioCodecs.join(','));
  }

  if (audioChannels !== undefined && audioChannels.length > 0) {
    query.set('audioChannels', audioChannels.join(','));
  }

  if (yearFrom !== undefined) {
    query.set('yearFrom', String(yearFrom));
  }

  if (yearTo !== undefined) {
    query.set('yearTo', String(yearTo));
  }

  if (minRating !== undefined) {
    query.set('minRating', String(minRating));
  }

  if (ids !== undefined) {
    query.set('ids', ids.join(','));
  }

  if (order !== undefined) {
    query.set('order', order);
  }

  if (minYourStars !== undefined) {
    query.set('minYourStars', String(minYourStars));
  }

  if (withVersions) {
    query.set('versions', 'all');
  }

  if (withDetails) {
    query.set('details', 'full');
  }

  if (showsOnce) {
    query.set('shows', 'once');
  }

  if (forHome) {
    query.set('home', 'yes');
  }

  return query;
};

/**
 * Checks a page of items the server sent, and learns the artwork it names.
 *
 * @param response - What the server answered.
 * @returns The page, and how many items match in total.
 */
const pageOf = async (response: Response): Promise<MediaPage> => {
  if (!response.ok) {
    throw new Error(`Items request failed with status ${response.status.toString()}`);
  }

  const page = MediaPageSchema.parse(await response.json());

  artworkRevisions.learn(page.items);
  artworkAddresses.learn(page.items);

  return page;
};

/**
 * Reads one page of a library in one request.
 *
 * @param libraryId - The library to read.
 * @param options - What to search for, what to narrow by, and which page to read.
 * @returns The page, and how many items match in total.
 */
const fetchOnePage = async (
  libraryId: string,
  options: ListItemsOptions = {},
): Promise<MediaPage> =>
  pageOf(
    await fetch(
      [
        `/api/libraries/${encodeURIComponent(libraryId)}/items`,
        itemsQueryOf(options).toString(),
      ].join('?'),
      { headers: { accept: 'application/json' } },
    ),
  );

/**
 * Reads one page of what several libraries hold together in one request, ordered across them all,
 * rather than a page from each. Uncounted, the total is only how far this page reaches, which is all
 * a rail wants and spares the server counting every match.
 *
 * @param libraryIds - The libraries to read.
 * @param options - What to search for, what to narrow by, and which page to read.
 * @param isCounted - Whether to count every match.
 * @returns The page, and how many items match in total.
 */
const fetchItemsAcross = async (
  libraryIds: readonly string[],
  options: ListItemsOptions = {},
  isCounted = true,
): Promise<MediaPage> => {
  const query = itemsQueryOf(options);

  query.set('libraryIds', libraryIds.join(','));

  if (!isCounted) {
    query.set('counted', 'no');
  }

  return pageOf(
    await fetch(['/api/library-items', query.toString()].join('?'), {
      headers: { accept: 'application/json' },
    }),
  );
};

/**
 * Reads one page of a library, with whatever narrowing was asked for. Paging is the server's concern
 * rather than this one's: a library of tens of thousands must not be shipped whole to draw one
 * screen of posters.
 *
 * A long list of ids is asked for a group at a time, since every id goes in the address and a server,
 * or a proxy in front of it, refuses an address past a few kilobytes. The groups are put back in
 * the order the server lists a library in, by title or newest first, then by id, and the page asked
 * for is taken from them. An order only the server can work out, by a profile's stars or by how well
 * a search matches, cannot be put back together here, so it is refused for a long list.
 *
 * @param libraryId - The library to read.
 * @param options - What to search for, what to narrow by, and which page to read.
 * @returns The page, and how many items match in total.
 */
const fetchLibraryItems = async (
  libraryId: string,
  options: ListItemsOptions = {},
): Promise<MediaPage> => {
  const { ids, limit = 60, offset = 0, ...rest } = options;

  if (ids === undefined || ids.length <= MOST_IDS_IN_AN_ADDRESS) {
    return fetchOnePage(libraryId, options);
  }

  if (rest.order === 'yourRating' || (rest.search !== undefined && rest.search.trim() !== '')) {
    throw new Error('A long list of ids is read in groups only in title or newest order.');
  }

  const pages = await Promise.all(
    inGroupsOf(ids, MOST_IDS_IN_AN_ADDRESS).map(async (group) =>
      fetchOnePage(libraryId, { ...rest, ids: group, limit: MOST_ON_A_PAGE }),
    ),
  );
  const found = pages.flatMap((page) => page.items);
  const byId = (left: MediaSummary, right: MediaSummary) =>
    left.id < right.id ? -1 : left.id > right.id ? 1 : 0;
  const ordered =
    rest.order === 'newest'
      ? [...found].sort(
          (left, right) =>
            Date.parse(right.addedAt) - Date.parse(left.addedAt) || byId(left, right),
        )
      : [...found].sort(
          (left, right) => left.title.localeCompare(right.title) || byId(left, right),
        );

  return { items: ordered.slice(offset, offset + limit), total: ordered.length };
};

/**
 * Reads everything about one item, including its streams — kept apart from the grid, which carries
 * only enough to draw a poster. Answers with nothing rather than throwing: this detail decorates
 * playback and must not be able to stop it.
 *
 * @param mediaId - The item to read.
 * @returns Everything held about it, or null where it could not be read.
 */
const fetchMediaDetail = async (mediaId: string): Promise<MediaDetail | null> => {
  const detail = await readFromServerOrAbsent(`/api/media/${mediaId}`, MediaDetailSchema);

  artworkRevisions.learn(
    detail === null ? [] : [detail, ...(detail.extras ?? []), ...(detail.versions ?? [])],
  );

  return detail;
};

const CorrectionSchema = z.object({ corrected: z.number(), jobId: z.string().nullable() });

type Correction = z.infer<typeof CorrectionSchema>;

const ProblemSchema = z.object({ error: z.string() });

const AnswerSchema = z.union([CorrectionSchema, ProblemSchema]);

/**
 * Corrects which catalogue entry a file is, from whatever an operator pasted — an address or a bare
 * identifier. The correction reaches every file of the same programme rather than the one episode.
 *
 * @param mediaId - The item being corrected.
 * @param reference - What was pasted.
 * @param kind - Whether it is a film or a programme, needed only for a bare number.
 * @param keep - The fields to keep as they stand rather than take from the new entry.
 * @returns How many files it reached, or why it was refused.
 */
const correctMatch = async (
  mediaId: string,
  reference: string,
  kind?: 'tv' | 'movie',
  keep?: readonly TitleField[],
): Promise<Correction | { problem: string }> => {
  const response = await fetch(`/api/media/${mediaId}/match`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    credentials: 'same-origin',
    body: JSON.stringify({
      reference,
      ...(kind === undefined ? {} : { kind }),
      ...(keep === undefined ? {} : { keep }),
    }),
  }).catch(() => null);

  if (response === null) {
    return { problem: say('common.theServerCouldNotBeReached') };
  }

  const answer = AnswerSchema.safeParse(await response.json().catch(() => null));

  if (response.ok && answer.success && 'corrected' in answer.data) {
    return answer.data;
  }

  return {
    problem:
      answer.success && 'error' in answer.data
        ? answer.data.error
        : say('common.theServerAnsweredStatus', { status: response.status.toString() }),
  };
};

const MovedSchema = z.object({ files: z.number().int(), jobId: z.string().nullable() });

/**
 * Moves files into another library, on its disk and in Valence, keeping what each has been watched
 * to, and has that library read them again as what it holds.
 *
 * @param mediaIds - The files to move, all from one library.
 * @param libraryId - The library they go to.
 * @returns How many moved and the job reading them again, or why not.
 */
const moveMedia = async (
  mediaIds: readonly string[],
  libraryId: string,
): Promise<z.infer<typeof MovedSchema> | { problem: string }> => {
  const response = await fetch('/api/media/move', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    credentials: 'same-origin',
    body: JSON.stringify({ mediaIds, libraryId }),
  }).catch(() => null);

  if (response === null) {
    return { problem: say('common.theServerCouldNotBeReached') };
  }

  const answer = z
    .union([MovedSchema, ProblemSchema])
    .safeParse(await response.json().catch(() => null));

  if (response.ok && answer.success && 'files' in answer.data) {
    return answer.data;
  }

  return {
    problem:
      answer.success && 'error' in answer.data
        ? answer.data.error
        : say('common.theServerAnsweredStatus', { status: response.status.toString() }),
  };
};

/**
 * Forgets a correction, putting a file back to whatever the catalogue finds on its own.
 *
 * @param mediaId - The item to un-correct.
 * @returns How many files it reached, or null where the server refused.
 */
const forgetCorrection = async (mediaId: string): Promise<Correction | null> => {
  const response = await fetch(`/api/media/${mediaId}/match`, {
    method: 'DELETE',
    credentials: 'same-origin',
  }).catch(() => null);

  if (response === null || !response.ok) {
    return null;
  }

  const body = CorrectionSchema.safeParse(await response.json().catch(() => null));

  return body.success ? body.data : null;
};

const RebuiltArtefactsSchema = z.object({ preview: z.boolean(), trickplay: z.boolean() });

type RebuiltArtefacts = z.infer<typeof RebuiltArtefactsSchema>;

/**
 * Throws away one item's preview clip and thumbnails so they are rendered again — the answer to
 * "that one looks wrong". Both false is not a failure: it means the item had nothing cached, which
 * is the state that was wanted.
 *
 * @param mediaId - The item to rebuild.
 * @returns What there was to throw away, or null where the server refused.
 */
const rebuildArtefacts = async (mediaId: string): Promise<RebuiltArtefacts | null> => {
  const response = await fetch(`/api/media/${mediaId}/artefacts/rebuild`, {
    method: 'POST',
    credentials: 'same-origin',
  }).catch(() => null);

  if (response === null || !response.ok) {
    return null;
  }

  const body = RebuiltArtefactsSchema.safeParse(await response.json().catch(() => null));

  return body.success ? body.data : null;
};

const PreviewMomentAnswerSchema = z.union([PreviewMomentSchema, ProblemSchema]);

const ClearedSchema = z.object({ cleared: z.boolean() });

/**
 * Chooses where an item's hover preview clip is cut from, instead of the automatic position, and
 * how long it runs where that is chosen too. The server cuts the new clip straight away.
 *
 * @param mediaId - The item whose preview is being chosen.
 * @param moment - Where to start, in seconds, and how long the clip runs where that is chosen.
 * @returns The moment the server kept, or why it was refused.
 */
const setPreviewMoment = async (
  mediaId: string,
  moment: { atSeconds: number; durationSeconds?: number | null },
): Promise<PreviewMoment | { problem: string }> => {
  const response = await fetch(`/api/media/${mediaId}/preview-moment`, {
    method: 'PUT',
    headers: { 'content-type': 'application/json' },
    credentials: 'same-origin',
    body: JSON.stringify(moment),
  }).catch(() => null);

  if (response === null) {
    return { problem: say('common.theServerCouldNotBeReached') };
  }

  const answer = PreviewMomentAnswerSchema.safeParse(await response.json().catch(() => null));

  if (response.ok && answer.success && 'atSeconds' in answer.data) {
    return answer.data;
  }

  return {
    problem:
      answer.success && 'error' in answer.data
        ? answer.data.error
        : say('common.theServerAnsweredStatus', { status: response.status.toString() }),
  };
};

/**
 * Puts an item's hover preview back to the automatic position, forgetting the moment somebody
 * chose for it.
 *
 * @param mediaId - The item whose preview is going back to automatic.
 * @returns Whether there was a chosen moment to forget, or null where the server refused.
 */
const clearPreviewMoment = async (mediaId: string): Promise<boolean | null> => {
  const response = await fetch(`/api/media/${mediaId}/preview-moment`, {
    method: 'DELETE',
    credentials: 'same-origin',
  }).catch(() => null);

  if (response === null || !response.ok) {
    return null;
  }

  const body = ClearedSchema.safeParse(await response.json().catch(() => null));

  return body.success ? body.data.cleared : null;
};

/**
 * Asks for a library to be scanned, answering with the job so the page can follow it. Scans by
 * default only what has changed since last time; forcing re-probes every file, which is what to do
 * when the catalogue is wrong rather than merely out of date.
 *
 * @param libraryId - The library to scan.
 * @param force - Whether to re-probe every file.
 * @returns The job to follow, or null where the request failed.
 */
const scanLibrary = async (
  libraryId: string,
  force = false,
  run?: { id: string; of: number },
): Promise<ScanJob | null> => {
  const asked = new URLSearchParams({
    ...(force ? { force: 'true' } : {}),
    ...(run === undefined ? {} : { runId: run.id, runOf: run.of.toString() }),
  }).toString();

  const query = asked === '' ? '' : `?${asked}`;
  const response = await fetch(`/api/libraries/${libraryId}/scan${query}`, {
    method: 'POST',
  });

  if (!response.ok) {
    return null;
  }

  return ScanJobSchema.parse(await response.json());
};

/**
 * Reads how a queued scan is getting on. A scan the server no longer knows about — restarted since,
 * or an identifier that was never real — is reported as unknown rather than thrown on, since that is
 * itself a terminal answer: whatever was watching should stop.
 *
 * @param jobId - The scan to ask about.
 * @returns Its state, and how far it has got where it has said.
 */
const readScanState = async (jobId: string): Promise<ScanProgress> => {
  const response = await fetch(`/api/libraries/scans/${jobId}`, {
    headers: { accept: 'application/json' },
  });

  if (!response.ok) {
    return { jobId, state: 'unknown', phase: null, processed: null, total: null, item: null };
  }

  return ScanProgressSchema.parse(await response.json());
};

/**
 * Deletes every item in a library and queues a scan to fill it again from nothing. A rebuild rather
 * than a rescan: nothing already stored is kept or reconciled against, which is the point of
 * reaching for this instead of a forced scan.
 *
 * @param libraryId - The library to rebuild.
 * @returns The scan to watch, or null where the server refused.
 */
const resetLibrary = async (libraryId: string): Promise<ScanJob | null> => {
  const response = await fetch(`/api/libraries/${libraryId}/reset`, { method: 'POST' });

  if (!response.ok) {
    return null;
  }

  return ScanJobSchema.parse(await response.json());
};

/**
 * Deletes a library and everything Valence knows about what is in it, stopping any work running for
 * it. The files it read are not touched.
 *
 * @param libraryId - The library to delete.
 * @returns Whether it was there to delete.
 */
const deleteLibrary = async (libraryId: string): Promise<boolean> => {
  const response = await fetch(`/api/libraries/${libraryId}`, { method: 'DELETE' });

  if (response.status === 404) {
    return false;
  }

  if (!response.ok) {
    throw new Error('The library could not be deleted.');
  }

  return true;
};

/**
 * Asks for the preview clips to be rendered again against the library's current audio language.
 * Lighter than a rescan: nothing is re-probed, re-matched or re-sampled, only the clips redrawn.
 *
 * @param libraryId - The library to redraw.
 * @returns The job to watch, or null where the server refused.
 */
const regenerateLibraryPreviews = async (libraryId: string): Promise<ScanJob | null> => {
  const response = await fetch(`/api/libraries/${libraryId}/regenerate-previews`, {
    method: 'POST',
  });

  if (!response.ok) {
    return null;
  }

  return ScanJobSchema.parse(await response.json());
};

export type {
  ListItemsOptions,
  CreateLibraryInput,
  Correction,
  UpdateLibraryInput,
  ScanJob,
  ScanState,
  ScanProgress,
  RebuiltArtefacts,
};

export { ScanJobSchema };

export {
  fetchLibraries,
  createLibrary,
  updateLibrary,
  fetchLibraryItems,
  fetchItemsAcross,
  moveMedia,
  fetchMediaDetail,
  scanLibrary,
  readScanState,
  resetLibrary,
  deleteLibrary,
  regenerateLibraryPreviews,
  correctMatch,
  forgetCorrection,
  rebuildArtefacts,
  setPreviewMoment,
  clearPreviewMoment,
};
