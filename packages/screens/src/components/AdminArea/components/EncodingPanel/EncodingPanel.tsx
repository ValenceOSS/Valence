import { sayAgainIfAny } from '@ValenceI18n/sayAgainIfAny';
import { FreshnessNote } from '@ValenceScreens/components/FreshnessNote/FreshnessNote';
import { PanelCardAction } from '@ValenceScreens/components/PanelCardAction/PanelCardAction';
import { useCallback, useMemo, useState } from 'react';
import { Badge } from '@ValenceLabs/core/components/Badge/Badge';
import { Button } from '@ValenceLabs/core/components/Button/Button';
import { Alert } from '@ValenceLabs/core/components/Alert/Alert';
import { AlertDialog } from '@ValenceLabs/core/components/AlertDialog/AlertDialog';
import { DataTable } from '@ValenceLabs/core/components/DataTable/DataTable';
import { EmptyState } from '@ValenceLabs/core/components/EmptyState/EmptyState';
import { Progress } from '@ValenceLabs/core/components/Progress/Progress';
import { RefreshCw as RefreshCwFilledIcon, Tape as TapeIcon } from '@keyline-icons/react/fill';
import { describeEncodeProgress } from '@ValenceClient/admin/describeEncodeProgress';
import { describeReencodeState } from '@ValenceClient/admin/describeReencodeState';
import { formatBytes } from '@ValenceCore/functions/formatBytes';
import { Card } from '@ValenceLabs/core/components/Card/Card';
import { Spinner } from '@ValenceLabs/core/components/Spinner/Spinner';
import { sortReencodes } from './sortReencodes';
import { useAdminCommand } from '@ValenceScreens/admin/useAdminCommand';
import type { DataTableColumn } from '@ValenceLabs/core/components/DataTable/DataTable.types';
import type { EncodingPanelProps } from './EncodingPanel.types';
import type { Reencode } from '@ValenceContracts/schemas/Reencode';
import { say } from '@ValenceI18n/say';
import { sayCount } from '@ValenceI18n/sayCount';

/**
 * What an encode is called on a screen listing several, which is the programme rather than the
 * episode standing in for it.
 *
 * @param reencode - The re-encode.
 * @returns What to call it.
 */
const nameOf = (reencode: Reencode): string =>
  reencode.seriesTitle === null ? reencode.title : `${reencode.seriesTitle} — ${reencode.title}`;

/**
 * What confirming one would free, where it is a replacement that has produced something.
 *
 * @param reencode - The re-encode.
 * @returns The saving in words, or nothing where there is not one to state yet.
 */
const freedBy = (reencode: Reencode): string | null => {
  if (reencode.mode === 'keep' || reencode.producedBytes === null) {
    return null;
  }

  const freed = reencode.originalSizeBytes - reencode.producedBytes;

  return freed <= 0 ? null : formatBytes(freed);
};

/**
 * Every re-encode an administrator has asked for: what is waiting for them, what is running, and
 * what has already happened.
 *
 * Waiting for judgement comes first, above everything, and that ordering is the feature rather than
 * a layout choice. Each one of those is holding both a film and its replacement until somebody
 * looks at it, nothing hurries them, and a queue of forgotten ones is exactly how a feature for
 * reclaiming storage ends up exhausting it.
 *
 * @param isUnreachable - Whether the server would not say.
 * @param isReading - Whether the re-encodes are still being read for the first time.
 * @param freshness - Whether what is shown, kept from last time, is being checked against the server.
 * @param reencodes - Every re-encode.
 * @param awaitingReviewCap - How many may wait for judgement before the queue pauses.
 * @param onReview - Called with the one to be judged.
 * @param onConfirmAll - Called with every one waiting, to keep each new encode and delete each
 *   original at once, after asking.
 * @param onStop - Called with the one to be stopped, answering whether it was.
 * @param onChoose - Called to open the chooser.
 */
const EncodingPanel = ({
  isUnreachable = false,
  isReading = false,
  freshness,
  reencodes,
  awaitingReviewCap = 5,
  onReview,
  onConfirmAll,
  onStop,
  onChoose,
}: EncodingPanelProps) => {
  const [stopping, setStopping] = useState<string | null>(null);
  const [isConfirmingAll, setIsConfirmingAll] = useState(false);
  const [isAskingToConfirmAll, setIsAskingToConfirmAll] = useState(false);

  useAdminCommand('reEncode', () => {
    onChoose();
  });

  const { awaitingReview, underWay, settled } = useMemo(
    () => sortReencodes(reencodes),
    [reencodes],
  );

  const stop = useCallback(
    async (reencode: Reencode) => {
      setStopping(reencode.id);
      await onStop(reencode);
      setStopping(null);
    },
    [onStop],
  );

  const columns = useMemo<DataTableColumn<Reencode>[]>(
    () => [
      {
        id: 'title',
        header: say('common.title'),
        accessorFn: nameOf,
        cell: ({ row }) => <span className="truncate text-text">{nameOf(row.original)}</span>,
      },
      {
        id: 'what',
        header: say('common.requested'),
        enableSorting: false,
        accessorFn: (one) => one.mode,
        cell: ({ row }) => (
          <span className="font-body text-xs text-muted">
            {row.original.mode === 'keep'
              ? say('screens.adminArea.encodingPanel.keptAlongside')
              : row.original.mode === 'audioOnly'
                ? say('common.audioOnly')
                : say('screens.adminArea.encodingPanel.replaced')}
            {row.original.quality === null ? '' : ` · ${row.original.quality}`}
          </span>
        ),
      },
      {
        id: 'state',
        header: say('screens.adminArea.encodingPanel.whatHappened'),
        accessorFn: (one) => one.state,
        cell: ({ row }) => (
          <Badge
            size="sm"
            tone={
              row.original.state === 'failed'
                ? 'error'
                : row.original.state === 'finished'
                  ? 'success'
                  : 'quiet'
            }
          >
            {describeReencodeState(row.original.state)}
          </Badge>
        ),
      },
      {
        id: 'failure',
        header: say('common.why'),
        enableSorting: false,
        cell: ({ row }) => (
          <span className="font-body text-xs text-muted">
            {sayAgainIfAny(row.original.failure) ?? '—'}
          </span>
        ),
      },
    ],
    [],
  );

  if (isUnreachable) {
    return (
      <Card title={say('common.encoding')}>
        <p className="text-sm text-muted">
          {say('screens.adminArea.encodingPanel.theReEncodingQueueCouldNot')}
        </p>
      </Card>
    );
  }

  if (isReading) {
    return (
      <Card title={say('common.waitingForYou')}>
        <Spinner
          center="area"
          size="sm"
          label={say('screens.adminArea.encodingPanel.readingTheReEncodes')}
        />
      </Card>
    );
  }

  return (
    <div className="flex flex-col gap-5">
      <Card
        title={say('common.waitingForYou')}
        actions={
          <>
            {freshness === undefined ? null : <FreshnessNote {...freshness} />}
            <PanelCardAction icon={RefreshCwFilledIcon} onClick={onChoose}>
              {say('screens.adminArea.encodingPanel.reEncodeSomething')}
            </PanelCardAction>
          </>
        }
      >
        {awaitingReview.length === 0 ? (
          <EmptyState
            icon={TapeIcon}
            title={say('screens.adminArea.encodingPanel.nothingIsWaiting')}
            detail={say('screens.adminArea.encodingPanel.aReplacementKeepsBothFilesUntil')}
          />
        ) : (
          <div className="flex flex-col gap-3">
            <Alert
              title={sayCount(
                'screens.adminArea.encodingPanel.countEncodesAreHoldingAFilm',
                awaitingReview.length,
              )}
              tone={awaitingReview.length >= awaitingReviewCap ? 'warning' : 'quiet'}
            >
              {awaitingReview.length >= awaitingReviewCap
                ? say('screens.adminArea.encodingPanel.theQueueHasPausedAtAwaitingReviewCap', {
                    awaitingReviewCap: awaitingReviewCap.toString(),
                  })
                : say('screens.adminArea.encodingPanel.nothingIsThrownAwayUntilYou')}
            </Alert>

            {onConfirmAll === undefined || awaitingReview.length < 2 ? null : (
              <>
                <Button
                  variant="secondary"
                  size="sm"
                  loading={isConfirmingAll}
                  onClick={() => {
                    setIsAskingToConfirmAll(true);
                  }}
                  className="self-end"
                >
                  {say('screens.adminArea.encodingPanel.confirmAll')}
                </Button>

                <AlertDialog
                  open={isAskingToConfirmAll}
                  destructive
                  busy={isConfirmingAll}
                  title={sayCount(
                    'screens.adminArea.encodingPanel.deleteCountOriginals',
                    awaitingReview.length,
                  )}
                  detail={say('screens.adminArea.encodingPanel.eachNewEncodeIsKeptAndIts')}
                  confirmLabel={say('screens.adminArea.encodingPanel.confirmAll')}
                  onOpenChange={(open) => {
                    if (!open) {
                      setIsAskingToConfirmAll(false);
                    }
                  }}
                  onConfirm={() => {
                    setIsConfirmingAll(true);
                    void onConfirmAll(awaitingReview.map((one) => one.id)).finally(() => {
                      setIsConfirmingAll(false);
                      setIsAskingToConfirmAll(false);
                    });
                  }}
                />
              </>
            )}

            <ul className="flex flex-col gap-2">
              {awaitingReview.map((one) => (
                <li
                  key={one.id}
                  className="flex items-center justify-between gap-4 rounded-lg border border-line bg-subtle p-3"
                >
                  <span className="flex min-w-0 flex-col">
                    <span className="truncate text-sm text-text">{nameOf(one)}</span>
                    <span className="font-body text-xs text-muted">
                      {formatBytes(one.originalSizeBytes)} →{' '}
                      {one.producedBytes === null
                        ? say('common.unknownSize')
                        : formatBytes(one.producedBytes)}
                      {freedBy(one) === null
                        ? ''
                        : ` · ${say('screens.adminArea.encodingPanel.freesSize', { size: freedBy(one) ?? '' })}`}
                    </span>
                  </span>

                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() => {
                      onReview(one);
                    }}
                  >
                    {say('screens.adminArea.encodingPanel.review')}
                  </Button>
                </li>
              ))}
            </ul>
          </div>
        )}
      </Card>

      <Card title={say('common.inProgress')}>
        {underWay.length === 0 ? (
          <EmptyState
            icon={RefreshCwFilledIcon}
            title={say('screens.adminArea.encodingPanel.nothingIsBeingEncoded')}
            size="compact"
          />
        ) : (
          <ul className="flex flex-col gap-3">
            {underWay.map((one) => (
              <li key={one.id} className="flex items-center gap-4">
                <span className="flex min-w-0 flex-1 flex-col gap-1">
                  <span className="flex min-w-0 items-center gap-2">
                    <span className="truncate text-sm text-text">{nameOf(one)}</span>

                    {one.origin === 'preTranscode' ? (
                      <Badge size="sm" tone="quiet">
                        {say('common.preTranscoding')}
                      </Badge>
                    ) : null}
                  </span>

                  <Progress
                    label={`${nameOf(one)}: ${describeReencodeState(one.state)}`}
                    value={one.state === 'queued' ? 0 : one.progress}
                    max={1}
                    detail={
                      <span className="font-body text-xs text-muted">
                        {describeReencodeState(one.state)}
                        {describeEncodeProgress(one) === ''
                          ? ''
                          : ` · ${describeEncodeProgress(one)}`}
                      </span>
                    }
                  />
                </span>

                <Button
                  variant="ghost"
                  size="sm"
                  loading={stopping === one.id}
                  onClick={() => {
                    void stop(one);
                  }}
                >
                  {say('common.stop')}
                </Button>
              </li>
            ))}
          </ul>
        )}
      </Card>

      <Card title={say('screens.adminArea.encodingPanel.alreadyDone')} padding="none">
        <DataTable
          label={say('screens.adminArea.encodingPanel.reEncodesThatHaveFinished')}
          columns={columns}
          rows={settled}
          pageSize={10}
          getRowId={(row) => row.id}
          empty={say('screens.adminArea.encodingPanel.nothingHasBeenReEncodedYet')}
        />
      </Card>
    </div>
  );
};

EncodingPanel.displayName = 'EncodingPanel';

export { EncodingPanel };
