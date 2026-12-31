import { useQueryClient } from "@tanstack/react-query";
import { Card } from "@ValenceLabs/core/components/Card/Card";
import { List } from "@ValenceLabs/core/components/List/List";
import { ListRow } from "@ValenceLabs/core/components/ListRow/ListRow";
import { saveRequestReleaseTypes } from "@ValenceClient/admin/fetchAdmin";
import { adminQueries } from "@ValenceClient/query/adminQueries";
import { DEFAULT_RELEASE_TYPES } from "@ValenceContracts/schemas/MediaRequest";
import { useSavedSetting } from "@ValenceScreens/admin/useSavedSetting";
import { ReleaseTypeChooser } from "@ValenceScreens/components/ReleaseTypeChooser/ReleaseTypeChooser";
import { t } from "@ValenceI18n/t";
import type { ReleaseType } from "@ValenceContracts/schemas/MediaRequest";
import type { ArtistRequestsCardProps } from "@ValenceScreens/components/AdminArea/components/ArtistRequestsCard/ArtistRequestsCard.types";

/**
 * Which of an artist's releases a request for them downloads, unless the person asking chooses
 * otherwise. Saves as it is changed.
 *
 * @param overview - What the server reports about itself.
 */
const ArtistRequestsCard = ({ overview }: ArtistRequestsCardProps) => {
  const cache = useQueryClient();

  const [types, changeTypes] = useSavedSetting<readonly ReleaseType[]>(
    overview?.settings.requestReleaseTypes ?? DEFAULT_RELEASE_TYPES,
    saveRequestReleaseTypes,
    {
      done: t("screens.adminArea.settingsPanel.releaseTypesSaved"),
      failed: t("screens.adminArea.settingsPanel.theReleaseTypesCouldNotBe"),
      onSaved: () => {
        void cache.invalidateQueries({ queryKey: adminQueries.overview().queryKey });
      },
    },
  );

  return (
    <Card title={t("screens.adminArea.artistRequestsCard.artistRequests")} padding="none">
      <List inset>
        <ListRow
          title={t("screens.adminArea.artistRequestsCard.artistReleases")}
          description={t("screens.adminArea.artistRequestsCard.artistReleasesDetail")}
        >
          <div className="w-72 max-w-full">
            <ReleaseTypeChooser
              value={[...types]}
              onChange={(next) => {
                changeTypes(next);
              }}
            />
          </div>
        </ListRow>
      </List>
    </Card>
  );
};

ArtistRequestsCard.displayName = "ArtistRequestsCard";

export { ArtistRequestsCard };
