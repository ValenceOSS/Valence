import { sayAgain } from '@ValenceI18n/sayAgain';
import { useEffect, useMemo, useRef, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { FormattedNumber } from '@ValenceLabs/core/components/FormattedNumber/FormattedNumber';
import { STATUS_BADGE_TONES } from '@ValenceScreens/requests/STATUS_BADGE_TONES';
import { Badge } from '@ValenceLabs/core/components/Badge/Badge';
import { Button } from '@ValenceLabs/core/components/Button/Button';
import { Alert } from '@ValenceLabs/core/components/Alert/Alert';
import { Dialog } from '@ValenceLabs/core/components/Dialog/Dialog';
import { DialogContent } from '@ValenceLabs/core/components/DialogContent/DialogContent';
import { DialogFooter } from '@ValenceLabs/core/components/DialogFooter/DialogFooter';
import { DialogHeader } from '@ValenceLabs/core/components/DialogHeader/DialogHeader';
import { DialogSubtitle } from '@ValenceLabs/core/components/DialogSubtitle/DialogSubtitle';
import { DialogTitle } from '@ValenceLabs/core/components/DialogTitle/DialogTitle';
import { Progress } from '@ValenceLabs/core/components/Progress/Progress';
import { TimeBars } from '@ValenceLabs/graphs/components/TimeBars/TimeBars';
import { Section } from '@ValenceLabs/core/components/Section/Section';
import { Card } from '@ValenceLabs/core/components/Card/Card';
import { LevelToggles } from '@ValenceScreens/components/ObservabilityPage/components/LevelToggles/LevelToggles';
import { worked } from '@ValenceLabs/core/components/Toast/worked';
import { LOG_LEVELS } from '@ValenceContracts/schemas/Log';
import type { LogLevel } from '@ValenceContracts/schemas/Log';
import { adminQueries } from '@ValenceClient/query/adminQueries';
import { describeJobKind } from '@ValenceClient/admin/describeJobKind';
import { describeElapsed } from '@ValenceClient/admin/describeElapsed';
import { describeWords } from '@ValenceClient/admin/describeWords';
import { useTicking } from '@ValenceScreens/clock/useTicking';
import { ElapsedTime } from '@ValenceScreens/components/ElapsedTime/ElapsedTime';
import { describeLogDay, describeLogTime } from '@ValenceClient/admin/describeLogTime';
import { describeLogSpan, describeLogTick } from '@ValenceClient/admin/describeLogTick';
import { logsAsText } from '@ValenceClient/admin/logsAsText';
import { describeLogLevel } from '@ValenceScreens/admin/describeLogLevel';
import { describeRunStatus } from '@ValenceScreens/status/describeRunStatus';
import type { JobTraceDialogProps } from './JobTraceDialog.types';
import { say } from '@ValenceI18n/say';
import { Sentence } from '@ValenceScreens/components/Sentence/Sentence';
import { sayCount } from '@ValenceI18n/sayCount';

const A_SECOND = 1000;

const LINES = 500;

const BARS = 40;

const LIVE_EVERY_MS = 2000;

const FACT =
  'flex flex-col gap-1.5 border-line px-4 py-3 max-sm:odd:border-e sm:not-first:border-s max-sm:nth-[n+3]:border-t';

const FACT_NAME = 'text-[0.6875rem] font-medium uppercase tracking-[0.08em] text-text/50';

const FACT_VALUE = 'text-sm font-medium tabular-nums text-text';

const writeToClipboard = async (text: string): Promise<void> => {
  await navigator.clipboard.writeText(text);
};

/**
 * Follows one run of a job from start to end: what kind of job it was and how it ended, how long it
 * took, how far it got, and every line it logged in the order it wrote them, each with how long after
 * the start it was said — so "it stalled at the third minute" is read straight off the page.
 *
 * The lines are the log filtered to this run, the latest five hundred of them read oldest first, so
 * a long run still shows what it is doing now rather than how it began; the same records the explorer
 * shows, so anything that can be done to a line there can be done from here by opening the run in the
 * log. The graph shows when in the run the noise came, which is usually where the trouble was.
 *
 * @param jobRunId - The run to follow, or null where none is open.
 * @param definitions - The jobs the server offers, for naming the run's kind.
 * @param onClose - Told to dismiss the dialog.
 * @param onOpenInLogs - Told the run's id, to open the log narrowed to it.
 * @param copy - How text reaches the clipboard.
 */
const JobTraceDialog = ({
  jobRunId,
  definitions,
  onClose,
  onOpenInLogs,
  copy = writeToClipboard,
}: JobTraceDialogProps) => {
  const cache = useQueryClient();
  const askedRun = useQuery({
    ...adminQueries.jobRun(jobRunId),
    refetchInterval: ({ state }) =>
      state.data?.status === 'running' || state.data?.status === 'queued' ? LIVE_EVERY_MS : false,
  });
  const isRunning = askedRun.data?.status === 'running';
  const isLive = isRunning || askedRun.data?.status === 'queued';
  const liveEvery = isLive ? LIVE_EVERY_MS : false;
  const askedLines = useQuery({
    ...adminQueries.logs({
      jobId: jobRunId,
      levels: [...LOG_LEVELS],
      sort: 'newest',
      limit: LINES,
    }),
    enabled: jobRunId !== null,
    refetchInterval: liveEvery,
  });
  const askedBars = useQuery({
    ...adminQueries.logHistogram({ jobId: jobRunId, levels: [...LOG_LEVELS], buckets: BARS }),
    enabled: jobRunId !== null,
    refetchInterval: liveEvery,
  });
  const askedIssues = useQuery({
    ...adminQueries.jobHistoryIssues(jobRunId),
    refetchInterval: liveEvery,
  });
  const now = useTicking(A_SECOND, isRunning);
  const wasLive = useRef(false);
  const [levels, setLevels] = useState<LogLevel[]>([...LOG_LEVELS]);

  useEffect(() => {
    if (wasLive.current && !isLive) {
      void cache.invalidateQueries({ queryKey: [...adminQueries.key, 'logs'] });
      void cache.invalidateQueries({ queryKey: [...adminQueries.key, 'logHistogram'] });
      void cache.invalidateQueries({ queryKey: [...adminQueries.key, 'jobHistoryIssues'] });
    }

    wasLive.current = isLive;
  }, [cache, isLive]);

  const run = askedRun.data ?? null;
  const lines = useMemo(() => [...(askedLines.data?.records ?? [])].reverse(), [askedLines.data]);
  const bars = askedBars.data;
  const labels = new Map(definitions.map((one) => [one.kind, sayAgain(one.label)]));
  const label =
    run === null
      ? say('screens.observabilityPage.jobTraceDialog.jobRun')
      : describeJobKind(run.kind, labels);
  const status =
    run === null ? null : describeRunStatus({ ...run, issueCount: askedIssues.data?.length });
  const startedAt = run?.startedAtMs ?? run?.createdAtMs ?? lines[0]?.atMs ?? 0;
  const tookMs =
    run === null || run.startedAtMs === null || run.finishedAtMs === null
      ? null
      : run.finishedAtMs - run.startedAtMs;
  const issues = askedIssues.data ?? [];
  const progress = run === null || run.status === 'completed' ? null : run.progress;
  const shownLines = lines.filter((line) => levels.includes(line.level));

  const toggleLevel = (level: LogLevel) => {
    setLevels((before) =>
      before.includes(level) ? before.filter((one) => one !== level) : [...before, level],
    );
  };

  return (
    <Dialog
      label={say('screens.observabilityPage.jobTraceDialog.jobTrace')}
      open={jobRunId !== null}
      onOpenChange={(open) => {
        if (!open) {
          onClose();
        }
      }}
      size="stage"
    >
      <DialogHeader close closeLabel={say('common.close')}>
        <DialogTitle>{label}</DialogTitle>
        <DialogSubtitle>
          {jobRunId === null
            ? undefined
            : say('screens.observabilityPage.jobTraceDialog.runJobRunId', { jobRunId })}
        </DialogSubtitle>
      </DialogHeader>

      <DialogContent>
        <div className="flex flex-col gap-5">
          {askedRun.isPending ? (
            <p className="text-sm text-muted">
              {say('screens.observabilityPage.jobTraceDialog.readingTheRun')}
            </p>
          ) : run === null ? (
            <Alert
              title={say('screens.observabilityPage.jobTraceDialog.thisRunIsNoLongerIn')}
              tone="quiet"
            >
              {say('screens.observabilityPage.jobTraceDialog.runsAreKeptForAMonth')}
            </Alert>
          ) : (
            <>
              <Card look="well" padding="none" className="overflow-hidden">
                <dl className="grid grid-cols-2 sm:grid-cols-4">
                  <div className={FACT}>
                    <dt className={FACT_NAME}>{say('common.status')}</dt>
                    <dd>
                      {status === null ? null : (
                        <Badge size="sm" tone={STATUS_BADGE_TONES[status.tone]}>
                          {status.label}
                        </Badge>
                      )}
                    </dd>
                  </div>

                  <div className={FACT}>
                    <dt className={FACT_NAME}>
                      {say('screens.observabilityPage.jobTraceDialog.started')}
                    </dt>
                    <dd className={FACT_VALUE}>
                      {run.startedAtMs === null
                        ? say('screens.observabilityPage.jobTraceDialog.waitingToStart')
                        : `${describeLogDay(run.startedAtMs)}, ${describeLogTime(run.startedAtMs)}`}
                    </dd>
                  </div>

                  <div className={FACT}>
                    <dt className={FACT_NAME}>
                      {run.finishedAtMs === null
                        ? say('screens.observabilityPage.jobTraceDialog.runningFor')
                        : say('common.took')}
                    </dt>
                    <dd className={FACT_VALUE}>
                      {tookMs === null ? (
                        run.startedAtMs === null ? (
                          '—'
                        ) : (
                          <ElapsedTime ms={Math.max(0, now - run.startedAtMs)} />
                        )
                      ) : (
                        <ElapsedTime ms={tookMs} />
                      )}
                    </dd>
                  </div>

                  <div className={FACT}>
                    <dt className={FACT_NAME}>
                      {say('screens.observabilityPage.jobTraceDialog.linesLogged')}
                    </dt>
                    <dd className={FACT_VALUE}>
                      <FormattedNumber value={askedLines.data?.total ?? 0} />
                    </dd>
                  </div>
                </dl>

                {progress === null ? null : (
                  <div className="flex flex-col gap-2 border-t border-line px-4 py-3">
                    <span className="text-xs text-muted">
                      <span className="font-medium text-text">
                        {describeWords(sayAgain(progress.phase))}
                      </span>
                      {' · '}
                      <Sentence
                        words="common.doneOfTotal"
                        fillings={{
                          done: <FormattedNumber value={progress.processed} />,
                          total: <FormattedNumber value={progress.total} />,
                        }}
                      />
                    </span>

                    <Progress
                      label={say('screens.observabilityPage.jobTraceDialog.labelProgress', {
                        label,
                      })}
                      value={progress.total === 0 ? null : progress.processed}
                      max={Math.max(progress.total, 1)}
                      full
                    />
                  </div>
                )}
              </Card>

              {run.errorMessage === null ? null : (
                <Alert
                  title={say('screens.observabilityPage.jobTraceDialog.howItFailed')}
                  tone="error"
                >
                  {sayAgain(run.errorMessage)}
                </Alert>
              )}

              {issues.length === 0 ? null : (
                <Alert
                  title={sayCount(
                    'screens.observabilityPage.jobTraceDialog.issuesWereRecorded',
                    issues.length,
                  )}
                  tone="warning"
                >
                  <ul className="flex max-h-60 flex-col gap-2 overflow-y-auto">
                    {issues.map((issue) => (
                      <li key={issue.id} className="flex flex-col gap-0.5">
                        <span className="break-all font-mono text-xs text-text">{issue.path}</span>
                        <span className="text-xs">{sayAgain(issue.reason)}</span>
                      </li>
                    ))}
                  </ul>
                </Alert>
              )}
            </>
          )}

          {bars === undefined || bars.buckets.length === 0 ? null : (
            <Card look="well" className="flex flex-col gap-3">
              <LevelToggles
                histogram={bars}
                levels={levels}
                isReading={askedBars.isFetching}
                onToggle={toggleLevel}
              />

              <TimeBars
                empty={say('ui.timeBars.nothingInThisTime')}
                legend={false}
                bars={bars.buckets.map((bucket) => ({
                  atMs: bucket.atMs,
                  values: {
                    debug: bucket.debug,
                    info: bucket.info,
                    warn: bucket.warn,
                    error: bucket.error,
                  },
                }))}
                series={LOG_LEVELS.filter((level) => levels.includes(level)).map((level) => ({
                  key: level,
                  label: describeLogLevel(level).label,
                  colour: describeLogLevel(level).colour,
                }))}
                bucketMs={bars.bucketMs}
                label={say('screens.observabilityPage.jobTraceDialog.howMuchThisRunLoggedOver')}
                formatTick={(atMs) => describeLogTick(atMs, bars.untilMs - bars.fromMs)}
                formatSpan={describeLogSpan}
              />
            </Card>
          )}

          <Section
            inset
            title={say('screens.observabilityPage.logExplorer.logLines')}
            actions={
              <span aria-live="polite" className="text-xs tabular-nums text-muted">
                <Sentence
                  words="screens.observabilityPage.logExplorer.showingShownOfTotal"
                  fillings={{
                    shown: <FormattedNumber value={shownLines.length} />,
                    total: <FormattedNumber value={askedLines.data?.total ?? 0} />,
                  }}
                />
              </span>
            }
          >
            <div className="-m-3 sm:-m-4">
              {askedLines.isPending ? (
                <p className="px-4 py-6 text-sm text-muted">
                  {say('screens.observabilityPage.jobTraceDialog.readingWhatItLogged')}
                </p>
              ) : shownLines.length === 0 ? (
                <p className="px-4 py-6 text-sm text-muted">
                  {say('screens.observabilityPage.jobTraceDialog.thisRunLoggedNothingOrWhat')}
                </p>
              ) : (
                <ol
                  aria-label={say(
                    'screens.observabilityPage.jobTraceDialog.whatThisRunLoggedInOrder',
                  )}
                  className="flex max-h-[45vh] flex-col divide-y divide-line overflow-y-auto overscroll-contain font-mono text-xs"
                >
                  {shownLines.map((line) => {
                    const look = describeLogLevel(line.level);

                    return (
                      <li
                        key={line.id}
                        className="flex items-start gap-2.5 border-s-2 px-3 py-1.5"
                        style={{ borderLeftColor: look.colour }}
                      >
                        <span className="w-24 shrink-0 whitespace-nowrap text-end tabular-nums text-muted">
                          {`+${describeElapsed(Math.max(0, line.atMs - startedAt))}`}
                        </span>

                        <span
                          className="w-14 shrink-0 font-semibold uppercase"
                          style={{ color: look.colour }}
                        >
                          {line.level}
                        </span>

                        <span className="min-w-0 flex-1 whitespace-pre-wrap break-words text-text">
                          {line.message}
                        </span>

                        {line.count > 1 ? (
                          <Badge size="sm" tone="quiet">
                            {`×${line.count.toLocaleString()}`}
                          </Badge>
                        ) : null}
                      </li>
                    );
                  })}
                </ol>
              )}
            </div>
          </Section>
        </div>
      </DialogContent>

      <DialogFooter
        dismiss={{ label: say('common.close'), onChoose: onClose }}
        confirm={{
          label: say('screens.observabilityPage.jobTraceDialog.openInTheLog'),
          disabled: jobRunId === null,
          onChoose: () => {
            if (jobRunId !== null) {
              onOpenInLogs(jobRunId);
            }
          },
        }}
      >
        <Button
          variant="ghost"
          disabled={lines.length === 0}
          onClick={() => {
            void copy(logsAsText(lines)).then(() => {
              worked(say('screens.observabilityPage.jobTraceDialog.copiedTheTrace'));
            });
          }}
        >
          {say('screens.observabilityPage.jobTraceDialog.copyTrace')}
        </Button>
      </DialogFooter>
    </Dialog>
  );
};

JobTraceDialog.displayName = 'JobTraceDialog';

export { JobTraceDialog };
