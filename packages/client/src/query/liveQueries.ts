import { MINUTE_MS } from '@ValenceCore/tokens/MINUTE_MS';
import { keepPreviousData, queryOptions } from '@tanstack/react-query';
import { readFromServer } from '@ValenceClient/query/readFromServer';
import {
  LiveGuideSchema,
  LiveRecordingsSchema,
  LiveSourcesSchema,
  XtreamAccountSchema,
} from '@ValenceContracts/schemas/LiveTv';
import { IptvOrgCatalogueSchema } from '@ValenceContracts/schemas/IptvOrgCatalogue';

const LIVE = ['live'] as const;

const GUIDES = [...LIVE, 'guide'] as const;

const guide = (from: string, until: string) =>
  queryOptions({
    queryKey: [...GUIDES, from, until],
    queryFn: () =>
      readFromServer(
        `/api/live/guide?${new URLSearchParams({ from, until }).toString()}`,
        LiveGuideSchema,
      ),
    staleTime: MINUTE_MS,
    refetchInterval: 5 * MINUTE_MS,
    placeholderData: keepPreviousData,
  });

const sources = () =>
  queryOptions({
    queryKey: [...LIVE, 'sources'],
    queryFn: async () => (await readFromServer('/api/live/sources', LiveSourcesSchema)).sources,
  });

const iptvOrg = () =>
  queryOptions({
    queryKey: [...LIVE, 'iptvOrg'],
    queryFn: () => readFromServer('/api/live/iptv-org', IptvOrgCatalogueSchema),
    staleTime: 60 * MINUTE_MS,
  });

const recordings = (channelId: string) =>
  queryOptions({
    queryKey: [...LIVE, 'recordings', channelId],
    queryFn: async () =>
      (
        await readFromServer(
          `/api/live/channels/${encodeURIComponent(channelId)}/recordings`,
          LiveRecordingsSchema,
        )
      ).recordings,
    staleTime: 5 * MINUTE_MS,
  });

const xtreamAccount = (sourceId: string) =>
  queryOptions({
    queryKey: [...LIVE, 'xtreamAccount', sourceId],
    queryFn: () =>
      readFromServer(
        `/api/live/sources/${encodeURIComponent(sourceId)}/account`,
        XtreamAccountSchema,
      ),
    staleTime: 30 * 1000,
    retry: false,
  });

const liveQueries = {
  key: LIVE,
  guides: GUIDES,
  guide,
  sources,
  iptvOrg,
  recordings,
  xtreamAccount,
};

export { liveQueries };
