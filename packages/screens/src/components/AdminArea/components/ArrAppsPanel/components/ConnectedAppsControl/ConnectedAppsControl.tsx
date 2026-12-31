import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { List } from "@ValenceLabs/core/components/List/List";
import { ListRow } from "@ValenceLabs/core/components/ListRow/ListRow";
import { Switch } from "@ValenceLabs/core/components/Switch/Switch";
import { saveControlsConnectedApps } from "@ValenceClient/admin/fetchAdmin";
import { adminQueries } from "@ValenceClient/query/adminQueries";
import { failureOfAnswer } from "@ValenceScreens/admin/failureOf";
import { tellOutcome } from "@ValenceScreens/admin/tellOutcome";
import { t } from "@ValenceI18n/t";

/**
 * Whether Valence works the connected apps libraries hand their requests to, from a title's page,
 * or leaves that to the apps themselves, with a switch that turns back where it could not be saved.
 */
const ConnectedAppsControl = () => {
  const cache = useQueryClient();
  const admin = useQuery(adminQueries.overview());
  const [isSaving, setIsSaving] = useState(false);
  const [shown, setShown] = useState<boolean | null>(null);
  const isOn = shown ?? admin.data?.settings.controlsConnectedApps ?? false;

  return (
    <List inset>
      <ListRow
        title={t(
          "screens.adminArea.arrAppsPanel.connectedAppsControl.controlConnectedAppsFromValence",
        )}
        description={t(
          "screens.adminArea.arrAppsPanel.connectedAppsControl.letsYouSearchAConnectedApps",
        )}
      >
        <Switch
          label={t(
            "screens.adminArea.arrAppsPanel.connectedAppsControl.controlConnectedAppsFromValence",
          )}
          hideLabel
          checked={isOn}
          disabled={admin.data === undefined || isSaving}
          onCheckedChange={() => {
            const next = !isOn;

            setShown(next);
            setIsSaving(true);

            void saveControlsConnectedApps(next)
              .then((saved) => {
                tellOutcome(
                  t(
                    "screens.adminArea.arrAppsPanel.connectedAppsControl.connectedAppsSettingSaved",
                  ),
                  failureOfAnswer(
                    saved,
                    t(
                      "screens.adminArea.arrAppsPanel.connectedAppsControl.theConnectedAppsSettingCouldNot",
                    ),
                  ),
                );

                return saved
                  ? cache.invalidateQueries({ queryKey: adminQueries.overview().queryKey })
                  : undefined;
              })
              .finally(() => {
                setShown(null);
                setIsSaving(false);
              });
          }}
        />
      </ListRow>
    </List>
  );
};

ConnectedAppsControl.displayName = "ConnectedAppsControl";

export { ConnectedAppsControl };
