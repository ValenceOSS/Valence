import { useQuery } from '@tanstack/react-query';
import { pluginQueries } from '@ValenceClient/query/pluginQueries';

/**
 * The themes plugins on this server offer that a television can draw in, which are those with dark
 * colours, since a television is always dark.
 *
 * @returns The themes, each with the plugin it is from.
 */
const useDarkThemes = () => {
  const contributions = useQuery(pluginQueries.contributions());

  return (contributions.data?.themes ?? []).filter((theme) => theme.dark !== undefined);
};

export { useDarkThemes };
