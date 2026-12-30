import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Card } from '@ValenceLabs/core/components/Card/Card';
import { List } from '@ValenceLabs/core/components/List/List';
import { ListRow } from '@ValenceLabs/core/components/ListRow/ListRow';
import { Switch } from '@ValenceLabs/core/components/Switch/Switch';
import { saveOnScreenFinding } from '@ValenceClient/admin/fetchAdmin';
import { adminQueries } from '@ValenceClient/query/adminQueries';
import { failureOfAnswer } from '@ValenceScreens/admin/failureOf';
import { tellOutcome } from '@ValenceScreens/admin/tellOutcome';
import { t } from '@ValenceI18n/t';

const SWITCHES = [
  {
    id: 'findsFaces',
    title: t('screens.adminArea.onScreenCard.findTheCast'),
    description: t('screens.adminArea.onScreenCard.findTheCastDescription'),
  },
  {
    id: 'findsSongs',
    title: t('screens.adminArea.onScreenCard.findSongs'),
    description: t('screens.adminArea.onScreenCard.findSongsDescription'),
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
    <Card title={t('common.whosOnScreen')}>
      <List>
        {SWITCHES.map(({ id, title, description }) => {
          const isOn = saving[id] ?? admin.data?.settings[id] ?? false;

          return (
            <ListRow key={id} title={title} description={description}>
              <Switch
                label={title}
                hideLabel
                checked={isOn}
                disabled={admin.data === undefined || saving[id] !== undefined}
                onCheckedChange={() => {
                  setSaving((was) => ({ ...was, [id]: !isOn }));

                  void saveOnScreenFinding({ [id]: !isOn })
                    .then((saved) => {
                      tellOutcome(
                        t('screens.adminArea.onScreenCard.saved'),
                        failureOfAnswer(saved, t('screens.adminArea.onScreenCard.couldNotBeSaved')),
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
            </ListRow>
          );
        })}
      </List>
    </Card>
  );
};

OnScreenCard.displayName = 'OnScreenCard';

export { OnScreenCard };
