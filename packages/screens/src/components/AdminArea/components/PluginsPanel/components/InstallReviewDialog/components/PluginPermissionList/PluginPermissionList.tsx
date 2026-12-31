import { List } from "@ValenceLabs/core/components/List/List";
import { ListRow } from "@ValenceLabs/core/components/ListRow/ListRow";
import { Section } from "@ValenceLabs/core/components/Section/Section";
import { describePermission } from "@ValenceClient/plugins/describePermission";
import { t } from "@ValenceI18n/t";
import type { PluginPermissionListProps } from "@ValenceScreens/components/AdminArea/components/PluginsPanel/components/InstallReviewDialog/components/PluginPermissionList/PluginPermissionList.types";

/**
 * What a plugin will be allowed to do once it is installed, each permission in plain words.
 *
 * @param permissions - What the plugin asks for.
 */
const PluginPermissionList = ({ permissions }: PluginPermissionListProps) => (
  <Section title={t("screens.pluginsPanel.installReviewDialog.itWillBeAllowedTo")} size="quiet">
    {permissions.length === 0 ? (
      <p className="text-sm text-muted">
        {t("screens.pluginsPanel.installReviewDialog.nothingBeyondDrawingItsOwnPages")}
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

PluginPermissionList.displayName = "PluginPermissionList";

export { PluginPermissionList };
