import { useQueryClient } from '@tanstack/react-query';
import { PanelCard } from '@ValenceUI/PanelCard';
import { SettingList } from '@ValenceUI/SettingList';
import { SettingRow } from '@ValenceUI/SettingRow';
import { saveRequestReleaseTypes } from '@ValenceClient/admin/fetchAdmin';
import { adminQueries } from '@ValenceClient/query/adminQueries';
import { DEFAULT_RELEASE_TYPES } from '@ValenceContracts/schemas/MediaRequest';
import { useSavedSetting } from '@ValenceScreens/admin/useSavedSetting';
import { ReleaseTypeChooser } from '@ValenceScreens/components/ReleaseTypeChooser/ReleaseTypeChooser';
import { t } from '@ValenceI18n/t';
import type { ReleaseType } from '@ValenceContracts/schemas/MediaRequest';
import type { ArtistRequestsCardProps } from './ArtistRequestsCard.types';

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
      done: t('screens.adminArea.settingsPanel.releaseTypesSaved'),
      failed: t('screens.adminArea.settingsPanel.theReleaseTypesCouldNotBe'),
      onSaved: () => {
        void cache.invalidateQueries({ queryKey: adminQueries.overview().queryKey });
      },
    },
  );

  return (
    <PanelCard title={t('screens.adminArea.artistRequestsCard.artistRequests')} isFlush>
      <SettingList isInset>
        <SettingRow
          title={t('screens.adminArea.artistRequestsCard.artistReleases')}
          description={t('screens.adminArea.artistRequestsCard.artistReleasesDetail')}
        >
          <div className="w-72 max-w-full">
            <ReleaseTypeChooser
              value={[...types]}
              onChange={(next) => {
                changeTypes(next);
              }}
            />
          </div>
        </SettingRow>
      </SettingList>
    </PanelCard>
  );
};

ArtistRequestsCard.displayName = 'ArtistRequestsCard';

export { ArtistRequestsCard };
