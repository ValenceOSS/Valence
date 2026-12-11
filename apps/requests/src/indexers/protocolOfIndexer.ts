import type { IndexerKind, ReleaseProtocol } from '@ValenceContracts/schemas/Indexer';

/**
 * How what an indexer of a kind lists is fetched: a torrent from a torrent indexer, whether it
 * speaks Torznab or is read from a definition, an NZB from a Newznab one, and a file straight from
 * a book catalogue.
 *
 * @param kind - The indexer's kind.
 * @returns How its releases are fetched.
 */
const protocolOfIndexer = (kind: IndexerKind): ReleaseProtocol => {
  switch (kind) {
    case 'torznab':
    case 'cardigann':
      return 'torrent';
    case 'newznab':
      return 'usenet';
    case 'opds':
    case 'annas':
      return 'direct';
  }
};

export { protocolOfIndexer };
