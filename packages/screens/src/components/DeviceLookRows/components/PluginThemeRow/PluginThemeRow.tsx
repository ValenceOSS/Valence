import { useQuery } from '@tanstack/react-query';
import { SettingChoice } from '@ValenceScreens/components/SettingChoice/SettingChoice';
import { ListRow } from '@ValenceLabs/core/components/ListRow/ListRow';
import { pluginQueries } from '@ValenceClient/query/pluginQueries';
import { say } from '@ValenceI18n/say';
import type { PluginThemeRowProps } from './PluginThemeRow.types';

const OWN = 'valence';

/**
 * A choice of the colour themes plugins on this server offer, beside Valence's own, kept on this
 * device like the light and dark choice above it once the editor it sits in is saved. Not drawn at
 * all where no plugin offers one.
 *
 * @param choice - The plugin theme chosen so far, written as `plugin/theme`, or nothing.
 * @param onChoose - Told which was chosen, or nothing for Valence's own.
 */
const PluginThemeRow = ({ choice, onChoose }: PluginThemeRowProps) => {
  const asked = useQuery(pluginQueries.contributions());
  const themes = asked.data?.themes ?? [];

  if (themes.length === 0) {
    return null;
  }

  const options = [
    {
      id: OWN,
      label: say('common.valence'),
      detail: say('screens.accountArea.pluginThemeRow.theColoursValenceComesWith'),
    },
    ...themes.map((theme) => ({
      id: `${theme.pluginId}/${theme.id}`,
      label: theme.name,
      detail: say('common.fromPluginName', { pluginName: theme.pluginName }),
    })),
  ];
  const selected = options.some((option) => option.id === choice) ? (choice ?? OWN) : OWN;

  return (
    <ListRow
      title={say('common.colours')}
      description={say('screens.accountArea.pluginThemeRow.aThemeFromAPluginReplaces')}
    >
      <SettingChoice
        label={say('common.colours')}
        options={options}
        selectedId={selected}
        onSelect={(id) => {
          onChoose(id === OWN ? null : id);
        }}
      />
    </ListRow>
  );
};

PluginThemeRow.displayName = 'PluginThemeRow';

export { PluginThemeRow };
