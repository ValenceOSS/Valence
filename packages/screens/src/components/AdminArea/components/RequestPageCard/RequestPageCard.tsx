import { useQueryClient } from '@tanstack/react-query';
import { PanelCard } from '@ValenceUI/PanelCard';
import { SettingList } from '@ValenceUI/SettingList';
import { SettingRow } from '@ValenceUI/SettingRow';
import { Switch } from '@ValenceUI/Switch';
import { savePlaysCatalogueTrailers, saveShowsCalendar } from '@ValenceClient/admin/fetchAdmin';
import { aboutQueries } from '@ValenceClient/query/aboutQueries';
import { adminQueries } from '@ValenceClient/query/adminQueries';
import { useSavedSetting } from '@ValenceScreens/admin/useSavedSetting';
import { PanelCardInfo } from '@ValenceScreens/components/PanelCardInfo/PanelCardInfo';
import { say } from '@ValenceI18n/say';
import type { RequestPageCardProps } from './RequestPageCard.types';

/**
 * How a title's request page looks: whether a muted trailer plays behind it, which needs trailers
 * turned on in the online services and says so while they are off — and whether the release
 * Calendar is offered beside Discover, which is off until an administrator turns it on.
 *
 * @param overview - What the server reports about itself.
 */
const RequestPageCard = ({ overview }: RequestPageCardProps) => {
  const cache = useQueryClient();
  const canPlay = overview?.settings.fetchesCatalogueTrailers ?? false;
  const title = say('screens.adminArea.requestPageCard.backgroundTrailers');

  const [plays, changePlays] = useSavedSetting(
    overview?.settings.playsCatalogueTrailers ?? false,
    savePlaysCatalogueTrailers,
    {
      done: say('screens.adminArea.settingsPanel.trailerPlayingSettingSaved'),
      failed: say('screens.adminArea.settingsPanel.theTrailerPlayingSettingCouldNotBe'),
      onSaved: () => {
        void cache.invalidateQueries({ queryKey: adminQueries.overview().queryKey });
      },
    },
  );

  const calendarTitle = say('screens.adminArea.requestPageCard.calendar');
  const [showsCalendar, changeShowsCalendar] = useSavedSetting(
    overview?.settings.showsCalendar ?? false,
    saveShowsCalendar,
    {
      done: say('screens.adminArea.requestPageCard.calendarSettingSaved'),
      failed: say('screens.adminArea.requestPageCard.theCalendarSettingCouldNotBeSaved'),
      onSaved: () => {
        void cache.invalidateQueries({ queryKey: adminQueries.overview().queryKey });
        void cache.invalidateQueries({ queryKey: aboutQueries.server().queryKey });
      },
    },
  );

  return (
    <PanelCard title={say('screens.adminArea.requestPageCard.requestPage')} isFlush>
      <SettingList isInset>
        <SettingRow
          title={title}
          info={
            <PanelCardInfo
              label={say('screens.adminArea.statStrip.aboutLabel', { label: title })}
              detail={say('screens.adminArea.requestPageCard.backgroundTrailersAbout')}
              align="start"
            />
          }
          description={
            canPlay
              ? say('screens.adminArea.requestPageCard.backgroundTrailersDetail')
              : say('screens.adminArea.requestPageCard.needsTrailersTurnedOn')
          }
        >
          <Switch
            label={title}
            isLabelHidden
            isOn={plays && canPlay}
            disabled={!canPlay}
            onToggle={() => {
              changePlays(!plays);
            }}
          />
        </SettingRow>

        <SettingRow
          title={calendarTitle}
          description={say('screens.adminArea.requestPageCard.calendarDetail')}
        >
          <Switch
            label={calendarTitle}
            isLabelHidden
            isOn={showsCalendar}
            onToggle={() => {
              changeShowsCalendar(!showsCalendar);
            }}
          />
        </SettingRow>
      </SettingList>
    </PanelCard>
  );
};

RequestPageCard.displayName = 'RequestPageCard';

export { RequestPageCard };
