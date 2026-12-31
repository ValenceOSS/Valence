import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Card } from "@ValenceLabs/core/components/Card/Card";
import { List } from "@ValenceLabs/core/components/List/List";
import { ListRow } from "@ValenceLabs/core/components/ListRow/ListRow";
import { Switch } from "@ValenceLabs/core/components/Switch/Switch";
import { failed } from "@ValenceLabs/core/components/Toast/failed";
import { PanelCardInfo } from "@ValenceScreens/components/PanelCardInfo/PanelCardInfo";
import { useServerHas } from "@ValenceClient/about/useServerHas";
import { changeProfiles } from "@ValenceClient/profiles/changeProfiles";
import { profileQueries } from "@ValenceClient/query/profileQueries";
import type { ChildPluginsProps } from "@ValenceScreens/components/HouseholdProfiles/components/ProfileControlsDialog/components/ChildPlugins/ChildPlugins.types";
import { t } from "@ValenceI18n/t";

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
  const isOffered = useServerHas("profiles.childPlugins") === true;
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
      method: "PUT",
      body: { isAllowed },
      ...(accountId === undefined ? {} : { accountId }),
    });

    if (refused === null) {
      await cache.invalidateQueries({ queryKey: profileQueries.key });
    } else {
      failed(refused);
    }

    setChanging(null);
  };

  return plugins.data === undefined || plugins.data.length === 0 ? null : (
    <Card
      title={t("common.plugins")}
      actions={
        <PanelCardInfo
          label={t("common.aboutName", { name: t("common.plugins") })}
          detail={t("screens.householdProfiles.theseSayTheySuitChildren", { name })}
        />
      }
      padding="none"
    >
      <List inset>
        {plugins.data.map((plugin) => {
          const isOn = changing?.id === plugin.id ? changing.isAllowed : plugin.isAllowed;

          return (
            <ListRow key={plugin.id} title={plugin.name} description={plugin.description}>
              <Switch
                label={t("screens.householdProfiles.letNameUsePlugin", {
                  name,
                  plugin: plugin.name,
                })}
                hideLabel
                checked={isOn}
                onCheckedChange={() => {
                  onChanging(() => {
                    void allow(plugin.id, !isOn);
                  });
                }}
              />
            </ListRow>
          );
        })}
      </List>
    </Card>
  );
};

ChildPlugins.displayName = "ChildPlugins";

export { ChildPlugins };
