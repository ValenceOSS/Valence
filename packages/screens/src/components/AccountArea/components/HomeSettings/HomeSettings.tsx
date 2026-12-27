import { useQuery } from '@tanstack/react-query';
import { Card } from '@ValenceLabs/core/components/Card/Card';
import { List } from '@ValenceLabs/core/components/List/List';
import { ListRow } from '@ValenceLabs/core/components/ListRow/ListRow';
import { SettingInfo } from '@ValenceScreens/components/SettingInfo/SettingInfo';
import { Switch } from '@ValenceLabs/core/components/Switch/Switch';
import { useServerHas } from '@ValenceClient/about/useServerHas';
import { profileQueries } from '@ValenceClient/query/profileQueries';
import { useProfileSetting } from '@ValenceScreens/profiles/useProfileSetting';
import { HomePanel } from '@ValenceScreens/components/AccountArea/components/HomePanel/HomePanel';
import { PluginHomeRowsPanel } from '@ValenceScreens/components/AccountArea/components/PluginHomeRowsPanel/PluginHomeRowsPanel';
import { say } from '@ValenceI18n/say';

/**
 * Everything about what the profile watching sees on its home page: the seasonal rows, which
 * libraries and genres show where the server can leave them out, and the rows plugins offer.
 */
const HomeSettings = () => {
  const profile = useQuery(profileQueries.watching()).data ?? null;
  const keep = useProfileSetting();
  const canLeaveOut = useServerHas('home.leavesOut') === true;
  const isShowingSeasonal = profile?.showsSeasonalRows ?? true;

  return (
    <>
      <Card title={say('screens.accountArea.homeSettings.rows')} padding="none">
        <List inset>
          <ListRow
            title={say('screens.accountArea.profileSettings.seasonalRows')}
            description={say('screens.accountArea.short.seasonalRows')}
            info={
              <SettingInfo
                name={say('screens.accountArea.profileSettings.seasonalRows')}
                detail={say('screens.accountArea.profileSettings.showsChristmasFilmsOnTheHomePage')}
              />
            }
          >
            <Switch
              label={say('screens.accountArea.profileSettings.seasonalRows')}
              hideLabel
              checked={isShowingSeasonal}
              disabled={profile === null}
              onCheckedChange={() => {
                keep({ showsSeasonalRows: !isShowingSeasonal });
              }}
            />
          </ListRow>
        </List>
      </Card>

      {canLeaveOut ? <HomePanel /> : null}

      <PluginHomeRowsPanel />
    </>
  );
};

HomeSettings.displayName = 'HomeSettings';

export { HomeSettings };
