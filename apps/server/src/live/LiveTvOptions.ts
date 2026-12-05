import type { IptvOrgCatalogueReader } from './createIptvOrgCatalogue';
import type { LiveRelay } from './createLiveRelay';
import type { LiveRoutes } from './createLiveRoutes';
import type { LiveTvService } from './LiveTvService';
import type { StoredLiveChannel } from './LiveTvStore';
import type { ServerPictures } from '@ValenceServer/linking/createServerPictures';
import type { TranscoderStreamedFile } from '@ValenceServer/transcoder/TranscoderClient';

type LiveTvOptions = {
  service: LiveTvService;
  relay: LiveRelay;
  iptvOrg: IptvOrgCatalogueReader;
  routes: LiveRoutes;
  pictures?: ServerPictures;
  startTranscoded?: (
    channel: StoredLiveChannel,
    proxy: string | null,
    keepsEverything?: boolean,
  ) => Promise<string | null>;
  joinTranscoded?: (
    channel: StoredLiveChannel,
    roomFor?: number | null,
    leaving?: string | null,
    viewer?: string | null,
  ) => Promise<{ manifestUrl: string | null; others: number } | null>;
  readTranscoded?: (
    liveId: string,
    name: string,
    viewer?: string | null,
  ) => Promise<TranscoderStreamedFile | null>;
};

export type { LiveTvOptions };
