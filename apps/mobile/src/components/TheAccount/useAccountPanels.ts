import { useIsWatchingKids } from '@ValenceClient/profiles/useIsWatchingKids';
import { useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { ACCOUNT_PANELS } from '@ValenceMobile/components/TheAccount/ACCOUNT_PANELS';
import * as Keyline from '@keyline-icons/react-native/fill';
import { glyphFor } from '@ValenceSDK/surface/glyphFor';
import { pluginQueries } from '@ValenceClient/query/pluginQueries';
import type { Segment } from '@ValenceMobile/components/SegmentedRow/SegmentedRow.types';

/**
 * The tabs of somebody's account: Valence's own, with no share links for a child's profile, then a
 * tab for each page a plugin on this server adds to it, named as the plugin names it.
 *
 * @returns The tabs, in the order they are drawn.
 */
const useAccountPanels = (): readonly Segment[] => {
  const contributions = useQuery(pluginQueries.contributions());
  const pages = contributions.data?.pages;
  const isKids = useIsWatchingKids();

  return useMemo(
    () => [
      ...ACCOUNT_PANELS.filter((panel) => !isKids || panel.id !== 'shares'),
      ...(pages ?? [])
        .filter((page) => page.placement === 'account')
        .map((page) => ({
          id: `plugin:${page.pluginId}:${page.pageId}`,
          label: page.title,
          icon: page.icon === null ? Keyline.Settings : glyphFor(Keyline, page.icon),
        })),
    ],
    [pages, isKids],
  );
};

export { useAccountPanels };
