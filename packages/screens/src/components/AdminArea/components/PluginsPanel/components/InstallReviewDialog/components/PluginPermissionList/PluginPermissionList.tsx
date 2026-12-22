import { List } from '@ValenceLabs/core/components/List/List';
import { ListRow } from '@ValenceLabs/core/components/ListRow/ListRow';
import { Section } from '@ValenceLabs/core/components/Section/Section';
import { describePermission } from '@ValenceClient/plugins/describePermission';
import { say } from '@ValenceI18n/say';
import type { PluginPermissionListProps } from './PluginPermissionList.types';

/**
 * What a plugin will be allowed to do once it is installed, each permission in plain words.
 *
 * @param permissions - What the plugin asks for.
 */
const PluginPermissionList = ({ permissions }: PluginPermissionListProps) => (
  <Section title={say('screens.pluginsPanel.installReviewDialog.itWillBeAllowedTo')} size="quiet">
    {permissions.length === 0 ? (
      <p className="text-sm text-muted">
        {say('screens.pluginsPanel.installReviewDialog.nothingBeyondDrawingItsOwnPages')}
      </p>
    ) : (
      <List>
        {permissions.map((permission) => {
          const said = describePermission(permission);

          return <ListRow key={permission.kind} title={said.title} description={said.detail} />;
        })}
      </List>
    )}
  </Section>
);

PluginPermissionList.displayName = 'PluginPermissionList';

export { PluginPermissionList };
