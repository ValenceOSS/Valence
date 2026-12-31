import { translateMessage } from "@ValenceI18n/translateMessage";
import { t } from "@ValenceI18n/t";
import {
  Calendar as CalendarIcon,
  Info as InfoIcon,
  Play as PlayFilledIcon,
  Stop as StopFilledIcon,
} from "@keyline-icons/react/fill";
import { Button } from "@ValenceLabs/core/components/Button/Button";
import { cn } from "@ValenceLabs/core/functions/cn";
import { describeTrigger } from "@ValenceClient/admin/describeTrigger";
import { describeCountdown } from "@ValenceScreens/components/AdminArea/components/JobRunner/describeCountdown";
import { ScanProgressBar } from "@ValenceScreens/components/AdminArea/components/ScanProgressBar/ScanProgressBar";
import type { JobTrigger } from "@ValenceClient/admin/fetchAdmin";
import type { JobRunnerRowProps } from "@ValenceScreens/components/AdminArea/components/JobRunner/components/JobRunnerRow/JobRunnerRow.types";

/**
 * Says when a job runs on its own in a few words: its first trigger, and how many more it has.
 *
 * @param triggers - What makes the job run on its own.
 * @returns The schedule to show on the row.
 */
const describeSchedule = (triggers: JobTrigger[]): string => {
  const [first, ...rest] = triggers;

  if (first === undefined) {
    return t("screens.jobRunner.jobRunnerRow.notScheduled");
  }

  const said = describeTrigger(first.trigger);

  return rest.length === 0 ? said : `${said} +${rest.length.toString()}`;
};

/**
 * One job on one line: what it is, how long until it next runs on its own, when it runs with a
 * button to change that, and a button to run or stop it now. A job that cannot be scheduled says it is run by hand only.
 * While it runs, its progress takes the place of its description, so a running job reads
 * differently from an idle one without a column of badges saying so. Compact, it stacks into a
 * narrow card instead, the button to run it leading its schedule on a line of their own.
 *
 * @param definition - The job.
 * @param triggers - What makes it run on its own.
 * @param nextRunAt - When it next runs on its own, or null where nothing will run it.
 * @param now - The moment to count down from.
 * @param summary - How far along it is, or null while it is not running.
 * @param isRunBlocked - Whether it has to wait for other work on a library before it can start.
 * @param isCompact - Whether it is stacked for a narrow space rather than laid out in columns.
 * @param onRun - Called to start it.
 * @param onStop - Called to stop it.
 * @param onWatch - Called to open what it is doing.
 * @param onOpenSchedule - Called with its kind to open its schedule.
 */
const JobRunnerRow = ({
  definition,
  triggers,
  nextRunAt,
  now,
  summary,
  isRunBlocked,
  isCompact = false,
  onRun,
  onStop,
  onWatch,
  onOpenSchedule,
}: JobRunnerRowProps) => {
  const isRunning = summary !== null;

  const about = (
    <div className="flex min-w-0 flex-col gap-1">
      <span className="flex min-w-0 items-center gap-2">
        {isRunning ? (
          <span
            aria-hidden
            className="size-1.5 shrink-0 rounded-full bg-primary motion-safe:animate-pulse"
          />
        ) : null}

        <span className="truncate text-sm font-medium text-text">
          {translateMessage(definition.label)}
        </span>
      </span>

      {summary === null ? (
        <span
          className={cn("truncate text-xs text-muted", isCompact ? "leading-5" : "")}
          title={translateMessage(definition.description)}
        >
          {translateMessage(definition.description)}
        </span>
      ) : (
        <span className={cn("flex min-w-0 items-center gap-1", isCompact ? "h-5" : "")}>
          <ScanProgressBar
            label={translateMessage(definition.label)}
            phase={summary.phase}
            processed={summary.processed}
            total={summary.total}
            item={summary.item}
            isStopping={summary.isStopping}
          />

          <Button
            variant="ghost"
            size="xs"
            icon={InfoIcon}
            label={t("screens.jobRunner.jobRunnerRow.whatLabelIsDoing", {
              label: translateMessage(definition.label),
            })}
            onClick={() => {
              onWatch(definition);
            }}
          />
        </span>
      )}
    </div>
  );

  const countdown = nextRunAt === null ? null : describeCountdown(nextRunAt - now);

  const schedule = definition.schedulable ? (
    <Button
      variant="secondary"
      size="xs"
      className={isCompact ? "min-w-0 justify-start" : "w-full justify-start"}
      aria-label={t("screens.jobRunner.jobRunnerRow.editTheScheduleForLabel", {
        label: translateMessage(definition.label),
      })}
      onClick={() => {
        onOpenSchedule(definition.kind);
      }}
      icon={CalendarIcon}
    >
      <span
        className={cn("truncate tabular-nums", triggers.length === 0 ? "text-muted" : "text-text")}
      >
        {describeSchedule(triggers)}
      </span>
    </Button>
  ) : (
    <span className="truncate px-2 text-xs text-muted">
      {t("screens.jobRunner.jobRunnerRow.runByHandOnly")}
    </span>
  );

  const action = isRunning ? (
    <Button
      variant="secondary"
      size="xs"
      aria-label={t("screens.jobRunner.jobRunnerRow.stopLabel", {
        label: translateMessage(definition.label),
      })}
      disabled={summary.isStopping}
      onClick={() => {
        onStop(definition);
      }}
      icon={StopFilledIcon}
    >
      {summary.isStopping ? t("common.stopping2") : t("common.stop")}
    </Button>
  ) : (
    <Button
      variant="secondary"
      size="xs"
      aria-label={t("common.runLabel", { label: translateMessage(definition.label) })}
      disabled={isRunBlocked}
      onClick={() => {
        onRun(definition);
      }}
      icon={PlayFilledIcon}
    >
      {t("common.run")}
    </Button>
  );

  if (isCompact) {
    return (
      <li className="flex flex-col gap-2 px-4 py-3">
        {about}

        <span className="-ms-2 flex w-full max-w-[26rem] min-w-0 items-center justify-between gap-2">
          {action}

          <span className="flex min-w-0 items-center gap-2">
            {schedule}
            {countdown === null ? null : (
              <span className="shrink-0 text-xs tabular-nums text-muted">{countdown}</span>
            )}
          </span>
        </span>
      </li>
    );
  }

  return (
    <li className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4 px-4 py-3 sm:grid-cols-[minmax(0,1fr)_6.5rem_11rem_6rem]">
      {about}

      <span className="hidden text-end text-xs tabular-nums text-muted sm:block">{countdown}</span>

      <span className="hidden min-w-0 justify-end sm:flex">{schedule}</span>

      <span className="flex justify-end">{action}</span>
    </li>
  );
};

JobRunnerRow.displayName = "JobRunnerRow";

export { JobRunnerRow };
