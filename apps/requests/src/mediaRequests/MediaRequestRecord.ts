import type { Fulfilment } from "@ValenceContracts/schemas/ArrApp";
import type {
  AskingProfile,
  MediaRequest,
  RequestCatalogue,
  SeasonFolder,
} from "@ValenceContracts/schemas/MediaRequest";
import type { RequestSearching } from "@ValenceContracts/schemas/RequestNow";
import type { BulkRecordStore } from "@ValenceRequests/stores/BulkRecordStore";
import type { RecordStore } from "@ValenceRequests/stores/RecordStore";

type MediaRequestRecord = Omit<
  MediaRequest,
  "state" | "items" | "requestedBy" | "releaseDate" | "profileName" | "isHandedOff"
> & {
  libraryPath: string;
  narrationsWanted?: string[] | null;
  seriesNarrators?: string[] | null;
  libraryFolder: string | null;
  seasonFolders: SeasonFolder[];
  libraryLanguage: string | null;
  aliases: string[];
  followsAfter: number | null;
  requestedById: string;
  requestedByName: string;
  requestedByProfile?: AskingProfile | null;
  runtimeMinutes: number | null;
  releaseDates: RequestCatalogue["releaseDates"];
  isEnded: boolean;
  catalogueCheckedAt: string;
  tvdbId: number | null;
  imdbId: string | null;
  handOff: Fulfilment | null;
  handOffId: number | null;
  searching?: RequestSearching | null;
};

type MediaRequestStore = RecordStore<MediaRequestRecord> &
  Pick<BulkRecordStore<MediaRequestRecord>, "removeAll">;

export type { MediaRequestRecord, MediaRequestStore };
