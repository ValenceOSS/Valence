import { EmptyState } from '@ValenceLabs/core/components/EmptyState/EmptyState';
import { ChartColumn as ChartIcon } from '@keyline-icons/react';
import { useState } from 'react';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import {
  BookOpen as BookOpenIcon,
  Film as FilmIcon,
  MusicNote as MusicNoteIcon,
} from '@keyline-icons/react/fill';
import { Card } from '@ValenceLabs/core/components/Card/Card';
import { List } from '@ValenceLabs/core/components/List/List';
import { ListRow } from '@ValenceLabs/core/components/ListRow/ListRow';
import { viewingQueries } from '@ValenceClient/query/viewingQueries';
import { libraryQueries } from '@ValenceClient/query/libraryQueries';
import {
  HISTORY_SUMMARY_RANGES,
  HistorySummaryRangeSchema,
} from '@ValenceContracts/schemas/HistorySummary';
import type { HistorySummaryRange } from '@ValenceContracts/schemas/HistorySummary';
import { PanelCardChoice } from '@ValenceScreens/components/PanelCardChoice/PanelCardChoice';
import { historyRangeName } from '@ValenceClient/history/historyRangeName';
import { statisticsOf } from '@ValenceClient/history/statisticsOf';
import { say } from '@ValenceI18n/say';

const ICONS = { watching: FilmIcon, music: MusicNoteIcon, books: BookOpenIcon } as const;

const RANGES = HISTORY_SUMMARY_RANGES.map((range) => ({
  id: range,
  label: historyRangeName(range),
}));

/**
 * What the profile watching has watched, heard and read over the last week, month or year, or over
 * all time: a row for each kind of library the server has, films, series and anime together, then
 * music, then books with audiobooks, each with its counts beneath its name and the time spent on
 * it at its end. A kind with nothing in the range is left out, and the card says so where every
 * one is. Starts on all time, keeps the figures it has while another range is read so the
 * card does not empty and refill, and shows nothing at all where the figures could not be read,
 * since the rest of the page stands without them.
 */
const ProfileNumbers = () => {
  const [range, setRange] = useState<HistorySummaryRange>('all');
  const libraries = useQuery(libraryQueries.all()).data ?? [];
  const summary = useQuery({
    ...viewingQueries.summary(range),
    placeholderData: keepPreviousData,
  }).data;

  if (summary === undefined) {
    return null;
  }

  const rows = statisticsOf(summary, new Set(libraries.map((library) => library.kind))).map(
    (row) => ({ ...row, icon: ICONS[row.id] }),
  );

  return (
    <Card
      title={say('common.statistics')}
      padding="none"
      actions={
        <PanelCardChoice
          label={say('screens.adminArea.statisticsRangeChoice.howFarBackToLook')}
          options={RANGES}
          value={range}
          onSelect={(id) => {
            const chosen = HistorySummaryRangeSchema.safeParse(id);

            if (chosen.success) {
              setRange(chosen.data);
            }
          }}
        />
      }
    >
      {rows.length === 0 ? (
        <EmptyState
          icon={ChartIcon}
          title={say('screens.accountArea.nothingInThisTime')}
          size="compact"
        />
      ) : (
        <List inset>
          {rows.map((row) => (
            <ListRow key={row.id} title={row.title} icon={row.icon} description={row.line}>
              {row.time === null ? null : (
                <span className="text-[0.9375rem] font-semibold text-text tabular-nums">
                  {row.time}
                </span>
              )}
            </ListRow>
          ))}
        </List>
      )}
    </Card>
  );
};

ProfileNumbers.displayName = 'ProfileNumbers';

export { ProfileNumbers };
