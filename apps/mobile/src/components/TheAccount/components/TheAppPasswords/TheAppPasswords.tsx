import { useQuery } from '@tanstack/react-query';
import { AGroup } from '@ValenceMobile/components/AGroup/AGroup';
import { AnAppPasswordPlugin } from '@ValenceMobile/components/TheAccount/components/TheAppPasswords/components/AnAppPasswordPlugin/AnAppPasswordPlugin';
import { pluginQueries } from '@ValenceClient/query/pluginQueries';
import { say } from '@ValenceI18n/say';

/**
 * This profile's app passwords, a part for each plugin that answers apps outside Valence, as the
 * web's security page has them. Nothing at all where no plugin takes them.
 */
const TheAppPasswords = () => {
  const contributions = useQuery(pluginQueries.contributions());
  const plugins = contributions.data?.apps ?? [];

  return plugins.length === 0 ? null : (
    <AGroup title={say('screens.appPasswordsPanel.appPasswords')}>
      {plugins.map((plugin) => (
        <AnAppPasswordPlugin
          key={plugin.pluginId}
          pluginId={plugin.pluginId}
          pluginName={plugin.pluginName}
        />
      ))}
    </AGroup>
  );
};

TheAppPasswords.displayName = 'TheAppPasswords';

export { TheAppPasswords };
