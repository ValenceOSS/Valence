import { ListNote } from '@ValenceLabs/core/components/ListNote/ListNote';
import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Card } from '@ValenceLabs/core/components/Card/Card';
import { List } from '@ValenceLabs/core/components/List/List';
import { ListRow } from '@ValenceLabs/core/components/ListRow/ListRow';
import { Switch } from '@ValenceLabs/core/components/Switch/Switch';
import { pluginQueries } from '@ValenceClient/query/pluginQueries';
import { chooseHomeRow } from '@ValenceClient/plugins/chooseHomeRow';
import { say } from '@ValenceI18n/say';

/**
 * The rows the plugins on this server offer for the home page, each shown there only once this
 * profile turns it on, and named for the plugin it comes from. Not drawn at all where no plugin
 * offers one.
 */
const PluginHomeRowsPanel = () => {
  const queryClient = useQueryClient();
  const offered = useQuery(pluginQueries.homeRowChoices());
  const [busy, setBusy] = useState<string | null>(null);
  const [problem, setProblem] = useState<string | null>(null);
  const rows = offered.data?.rows ?? [];

  if (rows.length === 0) {
    return null;
  }

  return (
    <Card title={say('screens.accountArea.pluginHomeRowsPanel.homeRowsFromPlugins')} padding="none">
      <List inset>
        {rows.map((row) => {
          const key = `${row.pluginId}/${row.rowId}`;

          return (
            <ListRow
              key={key}
              title={row.title}
              description={say('common.fromPluginName', { pluginName: row.pluginName })}
            >
              <Switch
                label={say('screens.accountArea.pluginHomeRowsPanel.showTitleOnHome', {
                  title: row.title,
                })}
                hideLabel
                checked={row.isChosen}
                disabled={busy !== null}
                onCheckedChange={() => {
                  setBusy(key);
                  setProblem(null);
                  void chooseHomeRow(row.pluginId, row.rowId, !row.isChosen)
                    .then(() =>
                      Promise.all([
                        queryClient.invalidateQueries({
                          queryKey: pluginQueries.homeRowChoices().queryKey,
                        }),
                        queryClient.invalidateQueries({
                          queryKey: pluginQueries.homeRows().queryKey,
                        }),
                      ]),
                    )
                    .catch((error: Error) => {
                      setProblem(error.message);
                    })
                    .finally(() => {
                      setBusy(null);
                    });
                }}
              />
            </ListRow>
          );
        })}

        {problem === null ? null : <ListNote tone="error">{problem}</ListNote>}
      </List>
    </Card>
  );
};

PluginHomeRowsPanel.displayName = 'PluginHomeRowsPanel';

export { PluginHomeRowsPanel };
