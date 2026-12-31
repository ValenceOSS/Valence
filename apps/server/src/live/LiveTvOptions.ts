import type { IptvOrgCatalogueReader } from "@ValenceServer/live/createIptvOrgCatalogue";
import type { LiveRelay } from "@ValenceServer/live/createLiveRelay";
import type { LiveRoutes } from "@ValenceServer/live/createLiveRoutes";
import type { LiveTvService } from "@ValenceServer/live/LiveTvService";
import type { StoredLiveChannel } from "@ValenceServer/live/LiveTvStore";
import type { ServerPictures } from "@ValenceServer/linking/createServerPictures";
import type { TranscoderStreamedFile } from "@ValenceServer/transcoder/TranscoderClient";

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
