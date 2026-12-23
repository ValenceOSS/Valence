import { useQuery } from '@tanstack/react-query';
import { SegmentedRow } from '@ValenceUI/SegmentedRow';
import { SettingRow } from '@ValenceUI/SettingRow';
import { Switch } from '@ValenceUI/Switch';
import { useServerHas } from '@ValenceClient/about/useServerHas';
import { useHasLinkedServers } from '@ValenceClient/linking/useHasLinkedServers';
import { profileQueries } from '@ValenceClient/query/profileQueries';
import { useProfileSetting } from '@ValenceScreens/profiles/useProfileSetting';
import { STILL_WATCHING_CHOICES } from '@ValenceClient/profiles/STILL_WATCHING_CHOICES';
import { STILL_WATCHING_OFF } from '@ValenceContracts/schemas/StillWatching';
import { say } from '@ValenceI18n/say';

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
      <SettingRow
        title={say('common.askIfYouAreStillWatching')}
        description={say('screens.accountArea.short.stillWatching')}
      >
        <SegmentedRow
          size="sm"
          fills
          className="w-64 max-w-full"
          tone="accent"
          label={say('common.askIfYouAreStillWatching')}
          items={STILL_WATCHING_CHOICES}
          value={
            profile === null || profile.askStillWatchingAfter === STILL_WATCHING_OFF
              ? 'off'
              : profile.askStillWatchingAfter.toString()
          }
          onSelect={(chosen) => {
            keep({ askStillWatchingAfter: chosen === 'off' ? STILL_WATCHING_OFF : Number(chosen) });
          }}
        />
      </SettingRow>

      {hasLinkedServers ? (
        <SettingRow
          title={say('screens.accountArea.profileSettings.preferTheBestCopy')}
          description={say('screens.accountArea.short.bestVersion')}
        >
          <Switch
            label={say('screens.accountArea.profileSettings.preferTheBestCopy')}
            isLabelHidden
            isOn={profile?.prefersBestCopy ?? false}
            disabled={profile === null}
            onToggle={() => {
              keep({ prefersBestCopy: !(profile?.prefersBestCopy ?? false) });
            }}
          />
        </SettingRow>
      ) : null}

      {canSkipIntros ? (
        <SettingRow
          title={say('screens.accountArea.profileSettings.skipIntrosAutomatically')}
          description={say('screens.accountArea.short.skipIntros')}
        >
          <Switch
            label={say('screens.accountArea.profileSettings.skipIntrosAutomatically')}
            isLabelHidden
            isOn={profile?.skipsIntros ?? false}
            disabled={profile === null}
            onToggle={() => {
              keep({ skipsIntros: !(profile?.skipsIntros ?? false) });
            }}
          />
        </SettingRow>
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
