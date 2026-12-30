import { useQuery } from '@tanstack/react-query';
import { Toggle } from '@ValenceLabs/core/components/Toggle/Toggle';
import { ToggleGroup } from '@ValenceLabs/core/components/ToggleGroup/ToggleGroup';
import { ListRow } from '@ValenceLabs/core/components/ListRow/ListRow';
import { Switch } from '@ValenceLabs/core/components/Switch/Switch';
import { useServerHas } from '@ValenceClient/about/useServerHas';
import { useHasLinkedServers } from '@ValenceClient/linking/useHasLinkedServers';
import { profileQueries } from '@ValenceClient/query/profileQueries';
import { useProfileSetting } from '@ValenceScreens/profiles/useProfileSetting';
import { STILL_WATCHING_CHOICES } from '@ValenceClient/profiles/STILL_WATCHING_CHOICES';
import { STILL_WATCHING_OFF } from '@ValenceContracts/schemas/StillWatching';
import { t } from '@ValenceI18n/t';

/**
 * What happens while the profile watching watches, wherever it does: how patient Valence is about
 * asking whether anybody is still there, whether a better copy on a linked server is played in place
 * of the one here, offered only where there is a linked server, and whether intros are skipped. Each is kept the moment it is changed.
 */
const WhileWatchingRows = () => {
  const profile = useQuery(profileQueries.watching()).data ?? null;
  const keep = useProfileSetting();
  const canShowOnScreen = useServerHas('playback.onScreen') === true;
  const canSkipIntros = useServerHas('playback.skipsIntros') === true;
  const hasLinkedServers = useHasLinkedServers();

  return (
    <>
      <ListRow
        title={t('common.askIfYouAreStillWatching')}
        description={t('screens.accountArea.short.stillWatching')}
      >
        <ToggleGroup
          size="sm"
          fill
          className="w-64 max-w-full"
          label={t('common.askIfYouAreStillWatching')}
          value={
            profile === null || profile.askStillWatchingAfter === STILL_WATCHING_OFF
              ? 'off'
              : profile.askStillWatchingAfter.toString()
          }
          onValueChange={(chosen) => {
            keep({ askStillWatchingAfter: chosen === 'off' ? STILL_WATCHING_OFF : Number(chosen) });
          }}
        >
          {STILL_WATCHING_CHOICES.map((one) => (
            <Toggle key={one.id} value={one.id}>
              {one.label}
            </Toggle>
          ))}
        </ToggleGroup>
      </ListRow>

      {hasLinkedServers ? (
        <ListRow
          title={t('screens.accountArea.profileSettings.preferTheBestCopy')}
          description={t('screens.accountArea.short.bestVersion')}
        >
          <Switch
            label={t('screens.accountArea.profileSettings.preferTheBestCopy')}
            hideLabel
            checked={profile?.prefersBestCopy ?? false}
            disabled={profile === null}
            onCheckedChange={() => {
              keep({ prefersBestCopy: !(profile?.prefersBestCopy ?? false) });
            }}
          />
        </ListRow>
      ) : null}

      {canSkipIntros ? (
        <ListRow
          title={t('screens.accountArea.profileSettings.skipIntrosAutomatically')}
          description={t('screens.accountArea.short.skipIntros')}
        >
          <Switch
            label={t('screens.accountArea.profileSettings.skipIntrosAutomatically')}
            hideLabel
            checked={profile?.skipsIntros ?? false}
            disabled={profile === null}
            onCheckedChange={() => {
              keep({ skipsIntros: !(profile?.skipsIntros ?? false) });
            }}
          />
        </ListRow>
      ) : null}

      {canShowOnScreen ? (
        <SettingRow
          title={say('common.whosOnScreen')}
          description={say('common.whosOnScreen.showWhenPaused')}
        >
          <Switch
            label={say('common.whosOnScreen')}
            isLabelHidden
            isOn={profile?.showsOnScreen ?? true}
            disabled={profile === null}
            onToggle={() => {
              keep({ showsOnScreen: !(profile?.showsOnScreen ?? true) });
            }}
          />
        </SettingRow>
      ) : null}
    </>
  );
};

WhileWatchingRows.displayName = 'WhileWatchingRows';

export { WhileWatchingRows };
