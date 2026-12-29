import { useMemo, useState } from 'react';
import { Checkbox } from '@ValenceLabs/core/components/Checkbox/Checkbox';
import { DataTable } from '@ValenceLabs/core/components/DataTable/DataTable';
import { Switch } from '@ValenceLabs/core/components/Switch/Switch';
import { bookCoverUrl } from '@ValenceClient/books/fetchBooks';
import { AUDIOBOOK_SOURCE_NAMES } from '@ValenceScreens/components/AdminArea/components/AudiobookMatchDialog/AUDIOBOOK_SOURCE_NAMES';
import { CoverCarousel } from '@ValenceScreens/components/AdminArea/components/AudiobookMatchDialog/components/CoverCarousel/CoverCarousel';
import type { DataTableColumn } from '@ValenceLabs/core/components/DataTable/DataTable.types';
import type { AudiobookField, AudiobookMatchRow } from '@ValenceContracts/schemas/AudiobookMatch';
import type { RecordingCompareProps } from './RecordingCompare.types';
import { say } from '@ValenceI18n/say';
import { sayCount } from '@ValenceI18n/sayCount';

const LABELS: Readonly<Record<AudiobookField, () => string>> = {
  title: () => say('common.title'),
  subtitle: () => say('screens.adminArea.audiobookMatchDialog.subtitle'),
  authors: () => say('screens.adminArea.audiobookMatchDialog.authors'),
  narrators: () => say('screens.adminArea.audiobookMatchDialog.narrators'),
  series: () => say('common.series'),
  overview: () => say('common.description'),
  genres: () => say('common.genres'),
  year: () => say('common.year'),
  publisher: () => say('screens.bookDialog.publisher'),
  language: () => say('common.language'),
  cover: () => say('screens.adminArea.audiobookMatchDialog.cover'),
  chapters: () => say('common.chapters'),
};

const OWN = 'own';

/**
 * An audiobook beside the recording it is about to be matched to, as the film comparison is: the
 * covers to choose from, large and sliding sideways — its own, the recording's, and those of every
 * other recording the search found, closest first and each image once, each saying whose it is —
 * then a switch to show the fields that would stay the same, and a row for each field the recording
 * would change, with its value now and the recording's, ticked where the new value is to be taken.
 *
 * @param bookId - The audiobook, whose own cover is drawn.
 * @param preview - The comparison.
 * @param covers - The covers the search found, best fit first.
 * @param taken - The fields that take the recording's value.
 * @param onTake - Told a field is to take the new value, or keep its own.
 * @param coverFrom - The recording whose cover is taken, or nothing to keep the book's own.
 * @param onCover - Told the cover chosen.
 */
const RecordingCompare = ({
  bookId,
  preview,
  covers,
  taken,
  onTake,
  coverFrom,
  onCover,
}: RecordingCompareProps) => {
  const [showsUnchanged, setShowsUnchanged] = useState(false);
  const rows = preview.rows.filter((row) => row.field !== 'cover');
  const changed = rows.filter((row) => row.next !== null && row.next !== row.current);
  const shown = showsUnchanged ? rows : changed;
  const choices = [
    {
      key: OWN,
      choice: null,
      src: bookCoverUrl(bookId),
      caption: say('screens.adminArea.fixMatchDialog.current'),
      label: say('screens.adminArea.audiobookMatchDialog.keepTheCurrentCover'),
    },
    ...(preview.match.coverUrl === null
      ? []
      : [
          {
            key: `${preview.match.source}:${preview.match.id}`,
            choice: { source: preview.match.source, id: preview.match.id },
            src: preview.match.coverUrl,
            caption: say('screens.adminArea.audiobookMatchDialog.thisRecording'),
            label: say('screens.adminArea.audiobookMatchDialog.coverFromName', {
              name: preview.match.title,
            }),
          },
        ]),
    ...covers
      .filter(
        (one, at, all) =>
          (one.source !== preview.match.source || one.id !== preview.match.id) &&
          one.coverUrl !== preview.match.coverUrl &&
          all.findIndex((other) => other.coverUrl === one.coverUrl) === at,
      )
      .map((one) => ({
        key: `${one.source}:${one.id}`,
        choice: { source: one.source, id: one.id },
        src: one.coverUrl,
        caption:
          one.narrators.length === 0
            ? AUDIOBOOK_SOURCE_NAMES[one.source]()
            : say('screens.adminArea.audiobookMatchDialog.readByNames', {
                names: one.narrators.join(', '),
              }),
        label: say('screens.adminArea.audiobookMatchDialog.coverFromName', { name: one.title }),
      })),
  ];
  const chosen =
    coverFrom === null || !taken.has('cover') ? OWN : `${coverFrom.source}:${coverFrom.id}`;

  const columns = useMemo<DataTableColumn<AudiobookMatchRow>[]>(
    () => [
      {
        id: 'take',
        header: '',
        enableSorting: false,
        meta: { end: true },
        cell: ({ row }) => (
          <Checkbox
            label={say('screens.adminArea.fixMatchDialog.takeTheNewField', {
              field: LABELS[row.original.field](),
            })}
            hideLabel
            checked={taken.has(row.original.field)}
            disabled={row.original.next === null || row.original.next === row.original.current}
            onCheckedChange={(isTaken) => {
              onTake(row.original.field, isTaken);
            }}
          />
        ),
      },
      {
        id: 'field',
        header: say('screens.adminArea.fixMatchDialog.field'),
        enableSorting: false,
        cell: ({ row }) => (
          <span className="text-sm whitespace-nowrap text-text">
            {LABELS[row.original.field]()}
          </span>
        ),
      },
      {
        id: 'current',
        header: say('screens.adminArea.fixMatchDialog.current'),
        enableSorting: false,
        cell: ({ row }) => (
          <span className="line-clamp-2 max-w-64 text-sm text-muted">
            {row.original.current ?? '—'}
          </span>
        ),
      },
      {
        id: 'next',
        header: say('screens.profileEditor.readProfileForm.new'),
        enableSorting: false,
        cell: ({ row }) => (
          <span className="line-clamp-2 max-w-72 text-sm text-text">
            {row.original.field === 'chapters' && row.original.next !== null
              ? sayCount('common.count.chapters', Number.parseInt(row.original.next, 10))
              : (row.original.next ?? '—')}
          </span>
        ),
      },
    ],
    [taken, onTake],
  );

  return (
    <div className="flex flex-col gap-4">
      <CoverCarousel
        label={say('screens.adminArea.audiobookMatchDialog.cover')}
        choices={choices}
        chosen={chosen}
        onChoose={(key) => {
          const picked = choices.find((one) => one.key === key)?.choice ?? null;

          onCover(picked);
          onTake('cover', picked !== null);
        }}
      />

      <span className="flex items-center justify-end gap-2.5">
        <span aria-hidden className="text-sm text-muted">
          {say('screens.adminArea.fixMatchDialog.showUnchanged')}
        </span>
        <Switch
          label={say('screens.adminArea.fixMatchDialog.showUnchanged')}
          hideLabel
          checked={showsUnchanged}
          onCheckedChange={() => {
            setShowsUnchanged(!showsUnchanged);
          }}
        />
      </span>

      {shown.length === 0 ? (
        <p className="font-body text-sm text-muted">
          {say('screens.adminArea.fixMatchDialog.nothingWouldChange')}
        </p>
      ) : (
        <DataTable
          label={say('screens.adminArea.fixMatchDialog.stepCompare')}
          columns={columns}
          rows={shown}
          getRowId={(row) => row.field}
          height="compact"
        />
      )}
    </div>
  );
};

RecordingCompare.displayName = 'RecordingCompare';

export { RecordingCompare };
