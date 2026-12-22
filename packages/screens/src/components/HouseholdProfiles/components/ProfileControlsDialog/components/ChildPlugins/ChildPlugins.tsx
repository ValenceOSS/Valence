import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { PanelCard } from '@ValenceUI/PanelCard';
import { SettingList } from '@ValenceUI/SettingList';
import { SettingRow } from '@ValenceUI/SettingRow';
import { Switch } from '@ValenceUI/Switch';
import { notify } from '@ValenceUI/notify';
import { PanelCardInfo } from '@ValenceScreens/components/PanelCardInfo/PanelCardInfo';
import { useServerHas } from '@ValenceClient/about/useServerHas';
import { changeProfiles } from '@ValenceClient/profiles/changeProfiles';
import { profileQueries } from '@ValenceClient/query/profileQueries';
import type { ChildPluginsProps } from './ChildPlugins.types';
import { say } from '@ValenceI18n/say';

/**
 * The plugins that say they are suitable for children, each with a switch that turns it off for one
 * child, and nothing at all where no plugin here says so.
 *
 * @param profile - The child's profile.
 * @param accountId - Whose account, where an administrator is looking at somebody else's.
 * @param onChanging - Handed each change before it is made, to make it once anything it needs first,
 *   such as the owner's PIN, is in place.
 */
const ChildPlugins = ({ profile, accountId, onChanging }: ChildPluginsProps) => {
  const cache = useQueryClient();
  const isOffered = useServerHas('profiles.childPlugins') === true;
  const [changing, setChanging] = useState<{ id: string; isAllowed: boolean } | null>(null);
  const plugins = useQuery({
    ...profileQueries.plugins(profile.id, accountId),
    enabled: isOffered,
  });
  const { name } = profile;

  const allow = async (id: string, isAllowed: boolean) => {
    if (changing !== null) {
      return;
    }

    setChanging({ id, isAllowed });

    const refused = await changeProfiles({
      path: `/${profile.id}/plugins/${encodeURIComponent(id)}`,
      method: 'PUT',
      body: { isAllowed },
      ...(accountId === undefined ? {} : { accountId }),
    });

    if (refused === null) {
      await cache.invalidateQueries({ queryKey: profileQueries.key });
    } else {
      notify.failed(refused);
    }

    setChanging(null);
  };

  return plugins.data === undefined || plugins.data.length === 0 ? null : (
    <PanelCard
      title={say('common.plugins')}
      actions={
        <PanelCardInfo
          label={say('common.aboutName', { name: say('common.plugins') })}
          detail={say('screens.householdProfiles.theseSayTheySuitChildren', { name })}
        />
      }
      isFlush
    >
      <SettingList isInset>
        {plugins.data.map((plugin) => {
          const isOn = changing?.id === plugin.id ? changing.isAllowed : plugin.isAllowed;

          return (
            <SettingRow key={plugin.id} title={plugin.name} description={plugin.description}>
              <Switch
                label={say('screens.householdProfiles.letNameUsePlugin', {
                  name,
                  plugin: plugin.name,
                })}
                isLabelHidden
                isOn={isOn}
                onToggle={() => {
                  onChanging(() => {
                    void allow(plugin.id, !isOn);
                  });
                }}
              />
            </SettingRow>
          );
        })}
      </SettingList>
    </PanelCard>
  );
};

ChildPlugins.displayName = 'ChildPlugins';

export { ChildPlugins };
