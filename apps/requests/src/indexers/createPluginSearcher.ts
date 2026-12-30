import { createHash } from 'node:crypto';
import { SearchAnswerSchema } from '@ValenceSDK/downloadClients/SearchAnswerSchema';
import type { SearchAsk } from '@ValenceSDK/downloadClients/SearchAskSchema';
import type { Release, ReleaseSearch } from '@ValenceContracts/schemas/Indexer';
import { toMessage } from '@ValenceI18n/toMessage';
import { IndexerFailure } from '@ValenceRequests/indexers/IndexerFailure';
import type { ReleaseSearcher } from '@ValenceRequests/indexers/ReleaseSearcher';
import type { DownloadClientRecord } from '@ValenceRequests/downloads/DownloadClientRecord';
import type { PluginCallChannel } from '@ValenceRequests/pluginCalls/createPluginCallChannel';

const MUSIC_CATEGORY = 3000;

const BOOK_CATEGORY = 7000;

/**
 * What a plugin's client is asked to look for, or nothing for a search it has no way to answer,
 * such as one for a film or an episode, or a reading of the newest releases, which asks for nothing.
 *
 * @param search - The search.
 * @returns The ask, or null.
 */
const askOf = (search: ReleaseSearch): SearchAsk | null =>
  search.mode === 'music' ||
  search.mode === 'book' ||
  (search.mode === 'search' && (search.query ?? '') !== '')
    ? {
        mode: search.mode,
        query: search.query ?? '',
        artist: search.artist ?? null,
        album: search.album ?? null,
        track: search.track ?? null,
      }
    : null;

/**
 * Searches a plugin's download client that finds its own releases, such as a Soulseek one, as if
 * it were an indexer: what it finds is a release like any other, judged by the same profile, named
 * for the client, and fetched by handing the client back the reference it gave.
 *
 * @param client - The client.
 * @param channel - How a plugin is asked something.
 * @returns The searcher.
 */
const createPluginSearcher = (
  client: Pick<DownloadClientRecord, 'id' | 'name' | 'priority' | 'plugin'>,
  channel: Pick<PluginCallChannel, 'call'>,
): ReleaseSearcher => ({
  id: client.id,
  name: client.name,
  priority: client.priority,
  search: async (search) => {
    const ask = askOf(search);

    if (ask === null || client.plugin === null) {
      return [];
    }

    const answered = await channel.call(client.plugin.id, client.plugin.clientId, 'search', ask);
    const read = SearchAnswerSchema.safeParse(answered.value);

    if (!read.success || 'refused' in read.data) {
      throw new IndexerFailure(
        toMessage('requests.indexers.pluginSearcher.nameCouldNotSearch', { name: client.name }),
      );
    }

    return read.data.releases.map((found): Release => ({
      id: createHash('sha256').update(`${client.id}:${found.ref}`).digest('hex').slice(0, 32),
      title: found.title,
      indexerId: client.id,
      indexerName: client.name,
      protocol: 'soulseek',
      sizeBytes: found.sizeBytes,
      seeders: found.sources,
      leechers: null,
      grabs: null,
      publishedAt: null,
      categories: [ask.mode === 'book' ? BOOK_CATEGORY : MUSIC_CATEGORY],
      downloadUrl: found.ref,
      magnetUrl: null,
      infoUrl: null,
      infoHash: null,
      downloadFactor: null,
      uploadFactor: null,
      minimumRatio: null,
      minimumSeedSeconds: null,
    }));
  },
});

export { createPluginSearcher };
