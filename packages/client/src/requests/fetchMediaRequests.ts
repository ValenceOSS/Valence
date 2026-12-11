import { HandedToSchema, HandOffDownloadSchema } from '@ValenceContracts/schemas/ArrApp';
import type { HandedTo, HandOffDownload } from '@ValenceContracts/schemas/ArrApp';
import { z } from 'zod';
import { readFromServer } from '@ValenceClient/query/readFromServer';
import { sendToRequests } from '@ValenceClient/requests/sendToRequests';
import { ReleaseSearchOutcomeSchema } from '@ValenceContracts/schemas/Indexer';
import {
  BlockedReleaseSchema,
  CatalogueSeasonSchema,
  MediaRequestDecidedSchema,
  MediaRequestSchema,
  MissingSearchSchema,
  MusicCatalogueHitSchema,
  RequestLogEntrySchema,
} from '@ValenceContracts/schemas/MediaRequest';
import type { Refusal } from '@ValenceClient/admin/readRefusal';
import type { Sent } from '@ValenceClient/requests/sendToRequests';
import type { Release, ReleaseSearchOutcome } from '@ValenceContracts/schemas/Indexer';
import type {
  BlockedRelease,
  CatalogueSeason,
  DownloadStop,
  MediaRequest,
  MediaRequestDecided,
  MediaRequestAsk,
  MediaRequestChange,
  MissingSearch,
  MusicCatalogueHit,
  MusicCatalogueKind,
  ProfileAskDecision,
  RequestLogEntry,
  SearchScope,
} from '@ValenceContracts/schemas/MediaRequest';
import { queryOfSearchScope } from '@ValenceClient/requests/queryOfSearchScope';
import type { AnimeAnswer } from '@ValenceContracts/schemas/Anime';

const REQUESTS = '/api/requests/media';

/**
 * Reads a request from what the server answered.
 *
 * @param response - The answer.
 * @returns The request.
 */
const readRequest = async (response: Response): Promise<MediaRequest> =>
  MediaRequestSchema.parse(await response.json());

/**
 * Reads the requests somebody may see, single songs among them: everybody's, for whoever approves
 * them, and otherwise their own.
 *
 * @returns The requests, newest first.
 */
const fetchMediaRequests = (): Promise<MediaRequest[]> =>
  readFromServer(`${REQUESTS}?songs=true`, z.array(MediaRequestSchema));

/**
 * Asks for a film, or a series or some of its seasons.
 *
 * @param asked - What to ask for.
 * @returns The request, or why not.
 */
const askForMedia = (asked: MediaRequestAsk): Promise<Sent<MediaRequest>> =>
  sendToRequests(REQUESTS, 'POST', asked, readRequest);

/**
 * Searches by hand for something before asking for it, making no request.
 *
 * @param asked - What would be asked for.
 * @returns What was found, best first, or why not.
 */
const findReleasesFor = (asked: MediaRequestAsk): Promise<Sent<ReleaseSearchOutcome>> =>
  sendToRequests(`${REQUESTS}/releases`, 'POST', asked, async (response) =>
    ReleaseSearchOutcomeSchema.parse(await response.json()),
  );

/**
 * Changes the seasons a request asks for, or what a film waits for.
 *
 * @param id - Which.
 * @param change - What to change.
 * @returns The request, or why not.
 */
const changeMediaRequest = (id: string, change: MediaRequestChange): Promise<Sent<MediaRequest>> =>
  sendToRequests(`${REQUESTS}/${id}`, 'PATCH', change, readRequest);

/**
 * Approves a request, so it is fetched.
 *
 * @param id - Which.
 * @returns The request, or why not.
 */
const approveMediaRequest = (id: string): Promise<Sent<MediaRequest>> =>
  sendToRequests(`${REQUESTS}/${id}/approve`, 'POST', undefined, readRequest);

/**
 * Wants something somebody else asked for too, so it shows among your requests and you are told
 * when it arrives.
 *
 * @param id - Which.
 * @returns The request, or why not.
 */
const joinMediaRequest = (id: string): Promise<Sent<MediaRequest>> =>
  sendToRequests(`${REQUESTS}/${id}/join`, 'POST', undefined, readRequest);

/**
 * Settles a later ask at a higher quality profile: switches the request to it, or keeps the one it
 * has.
 *
 * @param id - Which request.
 * @param decision - Which way.
 * @returns The request, or why not.
 */
const decideProfileAsk = (id: string, decision: ProfileAskDecision): Promise<Sent<MediaRequest>> =>
  sendToRequests(`${REQUESTS}/${id}/profile-ask`, 'POST', decision, readRequest);

/**
 * Chooses which narration of a book's audiobook to fetch, or more than one.
 *
 * @param id - Which request.
 * @param asins - The narrations chosen.
 * @returns The request as it now stands, or why it could not be chosen.
 */
const decideNarration = (id: string, asins: readonly string[]): Promise<Sent<MediaRequest>> =>
  sendToRequests(`${REQUESTS}/${id}/narration`, 'POST', { asins: [...asins] }, readRequest);

/**
 * Says which episodes an anime release holds that the request was unsure of, and fetches it read
 * that way, remembering the answer for its release group where asked to.
 *
 * @param id - Which request.
 * @param questionId - Which question.
 * @param answer - How the release numbers its episodes, and whether to remember it.
 * @returns The request as it now stands, or why it could not be fetched.
 */
const answerAnimeQuestion = (
  id: string,
  questionId: string,
  answer: AnimeAnswer,
): Promise<Sent<MediaRequest>> =>
  sendToRequests(
    `${REQUESTS}/${id}/questions/${encodeURIComponent(questionId)}`,
    'POST',
    answer,
    readRequest,
  );

/**
 * Lets a question about an anime release go without fetching it.
 *
 * @param id - Which request.
 * @param questionId - Which question.
 * @returns The request as it now stands, or why not.
 */
const dismissAnimeQuestion = (id: string, questionId: string): Promise<Sent<MediaRequest>> =>
  sendToRequests(
    `${REQUESTS}/${id}/questions/${encodeURIComponent(questionId)}`,
    'DELETE',
    undefined,
    readRequest,
  );

/**
 * Reads which connected app a request was handed to, with a link to its page there.
 *
 * @param id - Which request.
 * @returns The app, or null where it was not handed to one.
 */
const fetchHandedTo = async (id: string): Promise<HandedTo | null> =>
  (
    await sendToRequests(`${REQUESTS}/${id}/handed-to`, 'GET', undefined, async (response) =>
      HandedToSchema.parse(await response.json()),
    )
  ).value;

/**
 * Refuses a request.
 *
 * @param id - Which.
 * @param reason - Why, or nothing.
 * @returns The request, or why not.
 */
const refuseMediaRequest = (id: string, reason: string): Promise<Sent<MediaRequest>> =>
  sendToRequests(`${REQUESTS}/${id}/refuse`, 'POST', { reason }, readRequest);

/**
 * Approves or refuses several requests in one go.
 *
 * @param ids - Which requests.
 * @param decision - Whether they are approved or refused.
 * @param reason - Why they were refused, where they were.
 * @returns What was decided and what could not be, or why not.
 */
const decideMediaRequests = (
  ids: readonly string[],
  decision: 'approve' | 'refuse',
  reason = '',
): Promise<Sent<MediaRequestDecided>> =>
  sendToRequests(
    `${REQUESTS}/decide`,
    'POST',
    { ids: [...ids], decision, reason },
    async (response) => MediaRequestDecidedSchema.parse(await response.json()),
  );

/**
 * Reads what the connected app a request was handed to is downloading for it, where Valence
 * controls the app.
 *
 * @param id - Which request.
 * @returns Its downloads in the app.
 */
const fetchHandOffDownloads = (id: string): Promise<HandOffDownload[]> =>
  readFromServer(`${REQUESTS}/${id}/hand-off/downloads`, z.array(HandOffDownloadSchema));

/**
 * Reads the releases a request will not try again, and why each was given up on.
 *
 * @param id - Which request.
 * @returns What it will not try again.
 */
const fetchRequestBlocklist = (id: string): Promise<BlockedRelease[]> =>
  readFromServer(`${REQUESTS}/${id}/blocklist`, z.array(BlockedReleaseSchema));

/**
 * Lets a request try a release it had given up on again.
 *
 * @param id - Which request.
 * @param blockId - Which release it had given up on.
 * @returns Why not, where it could not be.
 */
const liftRequestBlock = async (id: string, blockId: string): Promise<Refusal> =>
  (
    await sendToRequests(`${REQUESTS}/${id}/blocklist/${blockId}`, 'DELETE', undefined, () =>
      Promise.resolve(null),
    )
  ).refusal;

/**
 * Tries again whatever failed in a request, and searches again for what is wanted: all of it, one
 * season, or one episode, which is followed if it was not.
 *
 * @param id - Which.
 * @param scope - The season or episode to narrow it to, or nothing for the whole request.
 * @returns The request, or why not.
 */
const retryMediaRequest = (
  id: string,
  scope: SearchScope | null = null,
): Promise<Sent<MediaRequest>> =>
  sendToRequests(
    `${REQUESTS}/${id}/retry${queryOfSearchScope(scope)}`,
    'POST',
    undefined,
    readRequest,
  );

/**
 * Stops a search under way for a request, taking nothing it found; what it was searching for is
 * searched for again later as usual.
 *
 * @param id - Which.
 * @returns The request, or why not.
 */
const stopSearchingMediaRequest = (id: string): Promise<Sent<MediaRequest>> =>
  sendToRequests(`${REQUESTS}/${id}/stop-search`, 'POST', undefined, readRequest);

/**
 * Says a request has been met by hand — a book somebody added to the library themselves — so it
 * stops waiting.
 *
 * @param id - Which.
 * @returns The request, or why not.
 */
const fulfilMediaRequest = (id: string): Promise<Sent<MediaRequest>> =>
  sendToRequests(`${REQUESTS}/${id}/fulfil`, 'POST', undefined, readRequest);

/**
 * Searches for a request by hand, every release judged: for all of it, for one season in packs, or
 * for one episode, on every indexer it may use or only some of them, by what it would be searched
 * for itself or by what was typed.
 *
 * @param id - Which.
 * @param scope - The season or episode to narrow it to, or nothing for the whole request.
 * @param indexers - The indexers to search, or nothing for every one the request may use.
 * @param typed - What was typed to search for, or nothing for the request's own searches.
 * @returns What was found, best first.
 */
const fetchMediaRequestReleases = (
  id: string,
  scope: SearchScope | null = null,
  indexers: readonly string[] | null = null,
  typed: string | null = null,
): Promise<ReleaseSearchOutcome> => {
  const scoped = queryOfSearchScope(scope);
  const narrowed =
    indexers === null
      ? scoped
      : `${scoped}${scoped === '' ? '?' : '&'}indexers=${indexers.join(',')}`;
  const asked =
    typed === null
      ? narrowed
      : `${narrowed}${narrowed === '' ? '?' : '&'}query=${encodeURIComponent(typed)}`;

  return readFromServer(`${REQUESTS}/${id}/releases${asked}`, ReleaseSearchOutcomeSchema);
};

/**
 * Reads the seasons a series has, to choose which to ask for.
 *
 * @param tmdbId - The series' catalogue id.
 * @returns Its seasons, specials first.
 */
const fetchSeriesSeasons = (tmdbId: number): Promise<CatalogueSeason[]> =>
  readFromServer(
    `/api/requests/catalogue/series/${tmdbId.toString()}/seasons`,
    z.array(CatalogueSeasonSchema),
  );

/**
 * Searches MusicBrainz for an artist or an album to ask for.
 *
 * @param query - What was typed.
 * @param kind - Whether artists or albums are looked for.
 * @returns What was found, best matches first.
 */
const searchMusicCatalogue = (
  query: string,
  kind: MusicCatalogueKind,
): Promise<MusicCatalogueHit[]> =>
  readFromServer(
    `/api/requests/catalogue/music?${new URLSearchParams({ query, kind }).toString()}`,
    z.array(MusicCatalogueHitSchema),
  );

/**
 * Reads what a request has done: every search, what it found, and what became of it.
 *
 * @param id - Which.
 * @returns What it did, newest first.
 */
const fetchMediaRequestLog = (id: string): Promise<RequestLogEntry[]> =>
  readFromServer(`${REQUESTS}/${id}/log`, z.array(RequestLogEntrySchema));

/**
 * Fetches a release picked by hand for a request, in place of what it has, or — for a film already
 * here — beside it as a second version.
 *
 * @param id - Which request.
 * @param release - The release.
 * @param keepsBoth - Whether a film keeps the copy it has as well.
 * @returns The request, or why not.
 */
const pickMediaRelease = (
  id: string,
  release: Release,
  keepsBoth = false,
): Promise<Sent<MediaRequest>> =>
  sendToRequests(
    `${REQUESTS}/${id}/pick`,
    'POST',
    keepsBoth ? { release, keepsBoth } : { release },
    readRequest,
  );

/**
 * Removes a request, stopping what it had started downloading — or cancels one of your own, taking
 * that with it, files and all, or only taking you off it while others want it too — and, for
 * whoever manages requesting, deleting the files it filed where asked.
 *
 * @param id - Which.
 * @param isDeletingDownloads - Whether what it had started downloading goes too.
 * @param isDeletingFiles - Whether the files it filed into the library go too.
 * @returns Why not, or nothing where it went.
 */
const removeMediaRequest = async (
  id: string,
  isDeletingDownloads = false,
  isDeletingFiles = false,
): Promise<Refusal> => {
  const query = new URLSearchParams({
    ...(isDeletingDownloads ? { deleteDownloads: 'true' } : {}),
    ...(isDeletingFiles ? { deleteFiles: 'true' } : {}),
  }).toString();

  return (
    await sendToRequests(
      `${REQUESTS}/${id}${query === '' ? '' : `?${query}`}`,
      'DELETE',
      undefined,
      () => Promise.resolve(null),
    )
  ).refusal;
};

/**
 * Stops one of a request's downloads, then looks for another release, waits for one picked by
 * hand, or stops getting what it was for.
 *
 * @param id - Which request.
 * @param downloadId - Which of its downloads.
 * @param stopping - What comes next, and whether what it downloaded is deleted.
 * @returns The request, or why not.
 */
const stopRequestDownload = (
  id: string,
  downloadId: string,
  stopping: DownloadStop,
): Promise<Sent<MediaRequest>> =>
  sendToRequests(
    `${REQUESTS}/${id}/downloads/${encodeURIComponent(downloadId)}/stop`,
    'POST',
    stopping,
    readRequest,
  );

/**
 * Follows, or stops following, some of the episodes or albums a request waits for.
 *
 * @param id - Which request.
 * @param itemIds - Which of what it waits for.
 * @param isFollowed - Whether they are followed now.
 * @returns The request, or why not.
 */
const followRequestItems = (
  id: string,
  itemIds: readonly string[],
  isFollowed: boolean,
): Promise<Sent<MediaRequest>> =>
  sendToRequests(
    `${REQUESTS}/${id}/follow`,
    'POST',
    { itemIds: [...itemIds], isFollowed },
    readRequest,
  );

/**
 * Searches now for everything still wanted, and anything a profile would upgrade.
 *
 * @returns How many requests were searched for, or why not.
 */
const searchMissing = (): Promise<Sent<MissingSearch>> =>
  sendToRequests(`${REQUESTS}/missing`, 'POST', undefined, async (response) =>
    MissingSearchSchema.parse(await response.json()),
  );

export {
  answerAnimeQuestion,
  dismissAnimeQuestion,
  approveMediaRequest,
  askForMedia,
  changeMediaRequest,
  decideMediaRequests,
  decideNarration,
  decideProfileAsk,
  fetchRequestBlocklist,
  fetchMediaRequestLog,
  fetchMediaRequestReleases,
  fetchHandedTo,
  fetchHandOffDownloads,
  fetchMediaRequests,
  fetchSeriesSeasons,
  findReleasesFor,
  fulfilMediaRequest,
  joinMediaRequest,
  liftRequestBlock,
  pickMediaRelease,
  refuseMediaRequest,
  removeMediaRequest,
  stopRequestDownload,
  followRequestItems,
  retryMediaRequest,
  stopSearchingMediaRequest,
  searchMissing,
  searchMusicCatalogue,
};
