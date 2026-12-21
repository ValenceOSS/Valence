import type { ViewerProfile } from '@ValenceContracts/schemas/ViewerProfile';
import type { MediaRequestKind } from '@ValenceContracts/schemas/MediaRequest';
import type { CatalogueBrowse, CatalogueSearch } from '@ValenceContracts/schemas/CatalogueTitle';

type SignedInProps = {
  litBy: ViewerProfile | null;
  onOut: () => void;
  onElsewhere: () => void;
};

type AKindOfPage =
  | { kind: 'title'; mediaId: string }
  | { kind: 'show'; libraryId: string; showId: string }
  | { kind: 'series'; seriesId: string }
  | { kind: 'person'; personId: number }
  | { kind: 'collection'; collectionId: string }
  | { kind: 'asking'; about: MediaRequestKind; id: string; isMore?: boolean; season?: number }
  | { kind: 'browsing'; browsing: CatalogueBrowse | CatalogueSearch; title: string }
  | { kind: 'calendar' }
  | { kind: 'downloads' }
  | { kind: 'requests' }
  | { kind: 'album'; albumId: string }
  | { kind: 'artist'; artistId: string }
  | { kind: 'playlist'; playlistId: string; isRequestingMissing?: boolean }
  | { kind: 'liked' }
  | { kind: 'mix'; mixId: string }
  | { kind: 'podcast'; showKey: string }
  | { kind: 'albums' }
  | { kind: 'compilations' }
  | { kind: 'artists' }
  | { kind: 'television'; code: string; askedFrom: string | null }
  | { kind: 'book'; bookId: string }
  | { kind: 'reading'; bookId: string; chapterId: string | null; isFromTheStart: boolean }
  | { kind: 'playing' }
  | { kind: 'listening' }
  | { kind: 'remote' }
  | { kind: 'me' }
  | { kind: 'inbox' }
  | { kind: 'account'; panel: string };

type APage = AKindOfPage & { from?: APage };

export type { APage, SignedInProps };
