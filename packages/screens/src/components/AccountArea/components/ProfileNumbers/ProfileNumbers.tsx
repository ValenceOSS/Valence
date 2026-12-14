import { useState } from 'react';
import type { ReactNode } from 'react';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import {
  BookOpen as BookOpenIcon,
  Film as FilmIcon,
  MusicNote as MusicNoteIcon,
} from '@keyline-icons/react/fill';
import { Icon } from '@ValenceUI/Icon';
import type { IconGlyph } from '@ValenceUI/Icon.types';
import { PanelCard } from '@ValenceUI/PanelCard';
import { SettingList } from '@ValenceUI/SettingList';
import { SettingRow } from '@ValenceUI/SettingRow';
import { viewingQueries } from '@ValenceClient/query/viewingQueries';
import { libraryQueries } from '@ValenceClient/query/libraryQueries';
import { isVideoKind } from '@ValenceContracts/functions/isVideoKind';
import {
  HISTORY_SUMMARY_RANGES,
  HistorySummaryRangeSchema,
} from '@ValenceContracts/schemas/HistorySummary';
import type { HistorySummaryRange } from '@ValenceContracts/schemas/HistorySummary';
import { PanelCardChoice } from '@ValenceScreens/components/PanelCardChoice/PanelCardChoice';
import { hoursInWords } from '@ValenceScreens/admin/hoursInWords';
import { say } from '@ValenceI18n/say';
import { sayCount } from '@ValenceI18n/sayCount';

const SECONDS_IN_AN_HOUR = 3600;

const RANGE_NAMES: Readonly<Record<HistorySummaryRange, string>> = {
  week: say('client.admin.logRanges.last7Days'),
  month: say('screens.adminArea.statisticsRangeChoice.last30Days'),
  year: say('screens.adminArea.statisticsRangeChoice.lastYear'),
  all: say('screens.accountArea.allTime'),
};

const RANGES = HISTORY_SUMMARY_RANGES.map((range) => ({ id: range, label: RANGE_NAMES[range] }));

/**
 * Writes the line under a kind's name: each count above nought, so the line never says nought of
 * anything.
 *
 * @param counts - The counts, each with how to write it.
 * @returns The line.
 */
const lineOf = (counts: readonly [number, (count: number) => string][]) =>
  counts
    .filter(([count]) => count > 0)
    .map(([count, write]) => write(count))
    .join(' · ');

/**
 * Writes a number of seconds as a person says a length of time, or nothing where there are none.
 *
 * @param seconds - The seconds.
 * @returns The time in words, if there was any.
 */
const timeOf = (seconds: number) =>
  seconds > 0 ? hoursInWords(seconds / SECONDS_IN_AN_HOUR) : undefined;

/**
 * What the profile watching has watched, heard and read over the last week, month or year, or over
 * all time: a row for each kind of library the server has, films, series and anime together, then
 * music, then books with audiobooks, each with its counts beneath its name and the time spent on
 * it at its end. A kind with nothing in the range is left out, and the card says so where every
 * one is. Starts on the last year, keeps the figures it has while another range is read so the
 * card does not empty and refill, and shows nothing at all where the figures could not be read,
 * since the rest of the page stands without them.
 */
const ProfileNumbers = () => {
  const [range, setRange] = useState<HistorySummaryRange>('year');
  const libraries = useQuery(libraryQueries.all()).data ?? [];
  const summary = useQuery({
    ...viewingQueries.summary(range),
    placeholderData: keepPreviousData,
  }).data;

  if (summary === undefined) {
    return null;
  }

  const kinds = new Set(libraries.map((library) => library.kind));
  const { watching, music, books } = summary;
  const booksRead = kinds.has('books') ? books.booksFinished : 0;
  const booksOnTheGo = kinds.has('books') ? books.booksStarted : 0;
  const audiobooksHeard = kinds.has('audiobooks') ? books.audiobooksFinished : 0;
  const secondsHeard = kinds.has('audiobooks') ? books.secondsListened : 0;

  const rows: { id: string; title: string; icon: IconGlyph; line: string; time?: ReactNode }[] = [
    ...([...kinds].some(isVideoKind) && watching.secondsWatched > 0
      ? [
          {
            id: 'watching',
            title: say('common.filmsAndShows'),
            icon: FilmIcon,
            line: lineOf([
              [watching.filmsFinished, (count) => sayCount('common.count.films', count)],
              [watching.episodesFinished, (count) => sayCount('common.count.episodes', count)],
              [watching.showsWatched, (count) => sayCount('common.count.shows', count)],
            ]),
            time: timeOf(watching.secondsWatched),
          },
        ]
      : []),
    ...(kinds.has('music') && music.plays > 0
      ? [
          {
            id: 'music',
            title: say('common.music'),
            icon: MusicNoteIcon,
            line: lineOf([[music.plays, (count) => sayCount('common.count.plays', count)]]),
            time: timeOf(music.secondsListened),
          },
        ]
      : []),
    ...(booksRead + booksOnTheGo + audiobooksHeard + secondsHeard > 0
      ? [
          {
            id: 'books',
            title: say('common.books'),
            icon: BookOpenIcon,
            line: lineOf([
              [booksRead, (count) => sayCount('screens.accountArea.count.booksRead', count)],
              [booksOnTheGo, (count) => sayCount('screens.accountArea.count.booksOnTheGo', count)],
              [
                audiobooksHeard,
                (count) => sayCount('screens.accountArea.count.audiobooksHeard', count),
              ],
            ]),
            time: timeOf(secondsHeard),
          },
        ]
      : []),
  ];

  return (
    <PanelCard
      title={say('common.statistics')}
      isFlush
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
        <p className="p-4 text-sm text-text-muted">
          {say('screens.accountArea.nothingInThisTime')}
        </p>
      ) : (
        <SettingList isInset>
          {rows.map((row) => (
            <SettingRow
              key={row.id}
              title={row.title}
              icon={<Icon of={row.icon} size={18} />}
              description={row.line}
            >
              {row.time === undefined ? null : (
                <span className="text-[0.9375rem] font-semibold text-text tabular-nums">
                  {row.time}
                </span>
              )}
            </SettingRow>
          ))}
        </SettingList>
      )}
    </PanelCard>
  );
};

ProfileNumbers.displayName = 'ProfileNumbers';

export { ProfileNumbers };
