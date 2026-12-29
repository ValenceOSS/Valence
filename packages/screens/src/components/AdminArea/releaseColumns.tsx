import { sayAgain } from '@ValenceI18n/sayAgain';
import { Badge } from '@ValenceLabs/core/components/Badge/Badge';
import { describeAge } from '@ValenceCore/functions/describeAge';
import { formatBytes } from '@ValenceCore/functions/formatBytes';
import type { DataTableColumn } from '@ValenceLabs/core/components/DataTable/DataTable.types';
import type { Release } from '@ValenceContracts/schemas/Indexer';
import type { Judgement } from '@ValenceContracts/schemas/QualityProfile';
import { qualityOfReleaseTitle } from '@ValenceClient/requests/qualityOfReleaseTitle';
import { describeNarration } from '@ValenceClient/requests/describeNarration';
import { describeEpisodeRun } from '@ValenceClient/requests/describeEpisodeRun';
import type { Narration } from '@ValenceContracts/schemas/MediaRequest';
import type { ReleaseKind } from '@ValenceClient/requests/qualityOfReleaseTitle';
import { say } from '@ValenceI18n/say';
import { sayCount } from '@ValenceI18n/sayCount';

type ReleaseColumnsOptions = {
  judged: ReadonlyMap<string, Judgement>;
  pickedId: string | null;
  now: number;
  kind?: ReleaseKind;
  narrations?: readonly Narration[];
};

const VERDICT_TIERS = 1_000_000_000;

/**
 * The columns every table of releases shares: what the release is and where it was found, how it
 * was judged where it was — picked, refused and why, or what it scored — and its size, who is
 * sharing it, and how old it is.
 *
 * @param judged - How each release was judged, by its id; empty where none were.
 * @param pickedId - The release that would be chosen, where one would.
 * @param now - The moment ages are told from.
 * @param kind - What the releases are for, where one kind: a column then says each one's quality
 *   or format, as fits films and series, music, or books, and for books another says who reads it
 *   and for how long. Where anime was judged, a column says which episodes each release holds,
 *   however it numbered them.
 * @param narrations - A book's narrations, which say who reads each and for how long.
 * @returns The columns.
 */
const releaseColumns = ({
  judged,
  pickedId,
  now,
  kind,
  narrations = [],
}: ReleaseColumnsOptions): DataTableColumn<Release>[] => [
  {
    id: 'title',
    header: say('common.release'),
    accessorFn: (release) => release.title,
    cell: ({ row }) => (
      <span className="flex min-w-0 flex-col gap-0.5">
        <span className="break-all text-sm text-text">{row.original.title}</span>

        <span className="flex flex-wrap items-center gap-2 text-xs text-muted">
          {row.original.indexerName}
          <Badge size="sm">
            {row.original.protocol === 'torrent'
              ? say('screens.adminArea.releaseColumns.torrent')
              : row.original.protocol === 'usenet'
                ? say('screens.adminArea.releaseColumns.usenet')
                : row.original.protocol === 'soulseek'
                  ? say('screens.adminArea.releaseColumns.soulseek')
                  : say('common.direct')}
          </Badge>
        </span>
      </span>
    ),
  },
  ...(kind === undefined
    ? []
    : [
        {
          id: 'quality',
          header:
            kind === 'video' ? say('common.quality') : say('screens.adminArea.webhookFields.shape'),
          accessorFn: (release: Release) => qualityOfReleaseTitle(release.title, kind) ?? '',
          cell: ({ row }: { row: { original: Release } }) => (
            <span className="whitespace-nowrap text-sm text-text">
              {qualityOfReleaseTitle(row.original.title, kind) ?? ''}
            </span>
          ),
        },
      ]),
  ...(kind === 'book'
    ? [
        {
          id: 'narration',
          meta: { hidesOnPhones: true },
          header: say('screens.adminArea.releaseColumns.narration'),
          accessorFn: (release: Release) => judged.get(release.id)?.narration ?? '',
          cell: ({ row }: { row: { original: Release } }) => {
            const narration = narrations.find(
              (one) => one.asin === judged.get(row.original.id)?.narration,
            );

            return (
              <span className="whitespace-nowrap text-sm text-text">
                {narration === undefined ? '' : describeNarration(narration)}
              </span>
            );
          },
        },
      ]
    : []),
  ...([...judged.values()].some((judgement) => judgement.holds !== undefined)
    ? [
        {
          id: 'holds',
          meta: { hidesOnPhones: true },
          header: say('common.episodes'),
          accessorFn: (release: Release) => describeEpisodeRun(judged.get(release.id)?.holds ?? []),
          cell: ({ row }: { row: { original: Release } }) => (
            <span className="whitespace-nowrap text-sm tabular-nums text-text">
              {describeEpisodeRun(judged.get(row.original.id)?.holds ?? [])}
            </span>
          ),
        },
      ]
    : []),
  ...(judged.size === 0
    ? []
    : [
        {
          id: 'verdict',
          header: say('screens.adminArea.releaseColumns.verdict'),
          accessorFn: (release: Release) => {
            const judgement = judged.get(release.id);

            return judgement === undefined
              ? -Number.MAX_SAFE_INTEGER
              : release.id === pickedId
                ? Number.MAX_SAFE_INTEGER
                : judgement.isRejected
                  ? judgement.score - VERDICT_TIERS
                  : judgement.score;
          },
          cell: ({ row }: { row: { original: Release } }) => {
            const judgement = judged.get(row.original.id);

            if (judgement === undefined) {
              return null;
            }

            const isPicked = pickedId === row.original.id;

            return (
              <span className="flex min-w-0 flex-col items-start gap-1">
                <Badge
                  size="sm"
                  tone={isPicked ? 'success' : judgement.isRejected ? 'error' : 'quiet'}
                >
                  {isPicked
                    ? say('screens.adminArea.releaseColumns.pickedScore', {
                        score: judgement.score.toString(),
                      })
                    : judgement.isRejected
                      ? say('common.refused')
                      : say('screens.adminArea.releaseColumns.scoresScore', {
                          score: judgement.score.toString(),
                        })}
                </Badge>

                <span className="text-xs text-muted">
                  {(judgement.isRejected ? judgement.rejections : judgement.reasons)
                    .map(sayAgain)
                    .join('. ')}
                </span>
              </span>
            );
          },
        },
      ]),
  {
    id: 'size',
    header: say('common.size'),
    accessorFn: (release) => release.sizeBytes ?? -1,
    cell: ({ row }) => (
      <span className="whitespace-nowrap text-sm text-text">
        {row.original.sizeBytes === null ? '—' : formatBytes(row.original.sizeBytes)}
      </span>
    ),
  },
  {
    id: 'peers',
    meta: { hidesOnPhones: true },
    header: say('common.peers'),
    accessorFn: (release) => release.seeders ?? release.grabs ?? -1,
    cell: ({ row }) => (
      <span className="whitespace-nowrap text-sm text-text">
        {row.original.protocol === 'direct'
          ? '—'
          : row.original.protocol === 'soulseek'
            ? (row.original.seeders?.toString() ?? '—')
            : row.original.protocol === 'usenet'
              ? row.original.grabs === null
                ? '—'
                : sayCount('common.count.grabs', row.original.grabs)
              : `${row.original.seeders?.toString() ?? '?'} / ${row.original.leechers?.toString() ?? '?'}`}
      </span>
    ),
  },
  {
    id: 'age',
    meta: { hidesOnPhones: true },
    header: say('screens.adminArea.releaseColumns.age'),
    accessorFn: (release) => (release.publishedAt === null ? 0 : Date.parse(release.publishedAt)),
    cell: ({ row }) => (
      <span className="whitespace-nowrap text-sm text-muted">
        {row.original.publishedAt === null
          ? '—'
          : (describeAge(row.original.publishedAt, now) ?? '—')}
      </span>
    ),
  },
];

export { releaseColumns };
