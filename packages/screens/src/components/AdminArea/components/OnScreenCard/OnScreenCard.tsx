import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { PanelCard } from '@ValenceUI/PanelCard';
import { SettingList } from '@ValenceUI/SettingList';
import { SettingRow } from '@ValenceUI/SettingRow';
import { Switch } from '@ValenceUI/Switch';
import { saveOnScreenFinding } from '@ValenceClient/admin/fetchAdmin';
import { adminQueries } from '@ValenceClient/query/adminQueries';
import { failureOfAnswer } from '@ValenceScreens/admin/failureOf';
import { tellOutcome } from '@ValenceScreens/admin/tellOutcome';
import { say } from '@ValenceI18n/say';

const SWITCHES = [
  {
    id: 'findsFaces',
    title: say('screens.adminArea.onScreenCard.findTheCast'),
    description: say('screens.adminArea.onScreenCard.findTheCastDescription'),
  },
  {
    id: 'findsSongs',
    title: say('screens.adminArea.onScreenCard.findSongs'),
    description: say('screens.adminArea.onScreenCard.findSongsDescription'),
  },
] as const;

/**
 * Whether the server looks through films and episodes for their cast and the songs in them, each
 * its own switch, since finding faces is far more work than finding songs.
 */
const OnScreenCard = () => {
  const cache = useQueryClient();
  const admin = useQuery(adminQueries.overview());
  const [saving, setSaving] = useState<Partial<Record<'findsFaces' | 'findsSongs', boolean>>>({});

  return (
    <PanelCard title={say('common.whosOnScreen')} isFlush>
      <SettingList isInset>
        {SWITCHES.map(({ id, title, description }) => {
          const isOn = saving[id] ?? admin.data?.settings[id] ?? false;

          return (
            <SettingRow key={id} title={title} description={description}>
              <Switch
                label={title}
                isLabelHidden
                isOn={isOn}
                disabled={admin.data === undefined || saving[id] !== undefined}
                onToggle={() => {
                  setSaving((was) => ({ ...was, [id]: !isOn }));

                  void saveOnScreenFinding({ [id]: !isOn })
                    .then((saved) => {
                      tellOutcome(
                        say('screens.adminArea.onScreenCard.saved'),
                        failureOfAnswer(
                          saved,
                          say('screens.adminArea.onScreenCard.couldNotBeSaved'),
                        ),
                      );

                      return saved
                        ? cache.invalidateQueries({ queryKey: adminQueries.overview().queryKey })
                        : undefined;
                    })
                    .finally(() => {
                      setSaving(({ [id]: _saved, ...rest }) => rest);
                    });
                }}
              />
            </SettingRow>
          );
        })}
      </SettingList>
    </PanelCard>
  );
};

OnScreenCard.displayName = 'OnScreenCard';

export { OnScreenCard };
