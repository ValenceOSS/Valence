import { DEFAULT_RELEASE_TYPES } from '@ValenceContracts/schemas/MediaRequest';
import { highestSeasonOf } from '@ValenceRequests/mediaRequests/highestSeasonOf';
import { requestFactsOf } from '@ValenceRequests/mediaRequests/requestFactsOf';
import { seasonsChosen } from '@ValenceRequests/mediaRequests/seasonsChosen';
import { episodesByChoice } from '@ValenceContracts/functions/episodesByChoice';
import type { MediaRequestDraftSchema } from '@ValenceContracts/schemas/MediaRequest';
import type { MediaRequestRecord } from '@ValenceRequests/mediaRequests/MediaRequestRecord';
import type { z } from 'zod';

/**
 * A request as it is first kept, from what was asked: approved or waiting on approval as the asker
 * may be, with the facts the catalogue gave, and with the connected app it is handed to where its
 * library hands requests off. Only a series keeps the seasons asked for — for anime, its cours —
 * whether it follows new ones and the last season there was to tell them by, and the folders the
 * library already keeps it in; and only an artist the kinds of release, albums alone where none
 * were named. A book series keeps its Audible id, the companions ticked, whether it keeps one
 * narrator, and who reads it in the library. A song keeps the album it is on and its place there.
 * A film or a series
 * the library already holds keeps the item it is there as.
 *
 * @param draft - What was asked, read.
 * @param id - Its id.
 * @param at - The moment it is made.
 * @returns The request.
 */
const recordFromDraft = (
  draft: z.infer<typeof MediaRequestDraftSchema>,
  id: string,
  at: string,
): MediaRequestRecord => ({
  id,
  kind: draft.kind,
  tmdbId: draft.tmdbId,
  musicBrainzId: draft.musicBrainzId,
  openLibraryId: draft.openLibraryId,
  asin: draft.kind === 'book' ? draft.asin : null,
  seriesAsin: draft.kind === 'bookSeries' ? draft.seriesAsin : null,
  seriesRequestId: null,
  ...requestFactsOf(draft.catalogue),
  libraryId: draft.libraryId,
  libraryPath: draft.libraryPath,
  libraryFolder: draft.kind === 'series' ? (draft.held?.folder ?? null) : null,
  seasonFolders: draft.kind === 'series' ? (draft.held?.seasonFolders ?? []) : [],
  libraryLanguage: draft.libraryLanguage ?? null,
  profileId: draft.profileId,
  isPickedByHand: draft.isPickedByHand,
  approval: draft.isApproved ? 'approved' : 'awaiting',
  refusedBecause: null,
  requestedById: draft.requestedBy.id,
  requestedByName: draft.requestedBy.name,
  requestedByProfile: draft.requestedBy.askingProfile ?? null,
  alsoAskedBy: [],
  origin: draft.origin,
  isFollowed: draft.origin === 'monitored',
  profileAsk: null,
  seasons:
    draft.kind === 'series'
      ? seasonsChosen(draft.seasons, draft.followsNewSeasons, episodesByChoice(draft.catalogue))
      : null,
  followsNewSeasons:
    (draft.kind === 'series' || draft.kind === 'bookSeries') && draft.followsNewSeasons,
  followsAfter: draft.kind === 'series' ? highestSeasonOf(episodesByChoice(draft.catalogue)) : null,
  releaseTypes: draft.kind === 'artist' ? (draft.releaseTypes ?? [...DEFAULT_RELEASE_TYPES]) : null,
  upgradesToLossless:
    (draft.kind === 'artist' || draft.kind === 'album') && draft.upgradesToLossless,
  bookFormats: draft.kind === 'book' || draft.kind === 'bookSeries' ? draft.bookFormats : null,
  companionsWanted: draft.kind === 'bookSeries' ? draft.companionsWanted : null,
  keepsOneNarrator: draft.kind === 'bookSeries' && draft.keepsOneNarrator,
  seriesNarrators: draft.kind === 'bookSeries' ? draft.seriesNarrators : null,
  narrations: draft.kind === 'book' ? (draft.catalogue.narrations ?? null) : null,
  song: draft.kind === 'song' ? (draft.catalogue.song ?? null) : null,
  narrationsWanted:
    draft.kind !== 'book'
      ? null
      : (draft.narrationsWanted ??
        ((draft.catalogue.narrations ?? []).length === 1
          ? (draft.catalogue.narrations ?? []).map((narration) => narration.asin)
          : null)),
  versions: null,
  mediaId: draft.kind === 'series' || draft.kind === 'film' ? (draft.held?.mediaId ?? null) : null,
  problem: null,
  problemCode: null,
  catalogueCheckedAt: at,
  tvdbId: draft.catalogue.tvdbId ?? null,
  imdbId: draft.catalogue.imdbId ?? null,
  handOff: draft.handOff,
  handOffId: null,
  createdAt: at,
  updatedAt: at,
});

export { recordFromDraft };
