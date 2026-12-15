import { useQuery } from '@tanstack/react-query';
import { aboutQueries } from '@ValenceClient/query/aboutQueries';

/**
 * Whether somebody who forgot their password can be emailed a link to reset it, which the way in
 * asks before offering to. A server too old to say is taken to allow it, as it always did.
 *
 * @returns Whether the server does not say it can't.
 */
const useCanResetPassword = (): boolean =>
  useQuery(aboutQueries.server()).data?.canResetPassword !== false;

export { useCanResetPassword };
