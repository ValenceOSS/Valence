import { queryOptions } from '@tanstack/react-query';
import { fetchHomePreferences } from '@ValenceClient/home/fetchHomePreferences';

const HOME = ['home'] as const;

/**
 * What this profile keeps off its home page.
 *
 * @param isWanted - Whether to ask, which is only where the server keeps it.
 * @returns The query.
 */
const preferences = (isWanted = true) =>
  queryOptions({
    queryKey: [...HOME, 'preferences'],
    queryFn: fetchHomePreferences,
    enabled: isWanted,
  });

const homeQueries = { key: HOME, preferences };

export { homeQueries };
