import { useQuery } from '@tanstack/react-query';
import { linkingQueries } from '@ValenceClient/query/linkingQueries';

/**
 * Whether this server is linked with any other, so settings about linked servers are only offered
 * where there is one. Nothing is assumed linked until the answer comes.
 *
 * @returns Whether there is a linked server.
 */
const useHasLinkedServers = (): boolean => (useQuery(linkingQueries.faces()).data ?? []).length > 0;

export { useHasLinkedServers };
