import { Button } from "@ValenceLabs/core/components/Button/Button";
import { FormattedNumber } from "@ValenceLabs/core/components/FormattedNumber/FormattedNumber";
import { cn } from "@ValenceLabs/core/functions/cn";
import { RUN_FILTER_LOOKS } from "@ValenceScreens/status/RUN_FILTER_LOOKS";
import type { JobRunFilter } from "@ValenceContracts/schemas/JobRun";
import type { JobRunMixProps } from "@ValenceScreens/components/ObservabilityPage/components/JobRunMix/JobRunMix.types";
import { Fragment } from "react";
import type { ReactNode } from "react";
import { t } from "@ValenceI18n/t";
import { tParts } from "@ValenceI18n/tParts";

const SEGMENTS = [
  {
    id: "completed",
    dot: RUN_FILTER_LOOKS.completed.dot,
    counted: "screens.observabilityPage.jobRunMix.countCompleted",
  },
  {
    id: "withIssues",
    dot: RUN_FILTER_LOOKS.withIssues.dot,
    counted: "screens.observabilityPage.jobRunMix.countWithIssues",
  },
  {
    id: "failed",
    dot: RUN_FILTER_LOOKS.failed.dot,
    counted: "screens.observabilityPage.jobRunMix.countFailed",
  },
  {
    id: "stopped",
    dot: RUN_FILTER_LOOKS.stopped.dot,
    counted: "screens.observabilityPage.jobRunMix.countStopped",
  },
] as const;

const FIGURE = "flex items-center gap-2";

/**
 * One figure of the line: plain where the figures only tell, and a button that lists the runs it
 * counts where they can be chosen, pressed while its runs are the ones listed.
 *
 * @param filter - Which runs the figure counts.
 * @param label - The figure in words, read out for the button.
 * @param chosen - Which runs are listed, if narrowed.
 * @param onChoose - Told which runs to list, where the figures can be chosen.
 * @param children - The dot and the counted words.
 */
const Figure = ({
  filter,
  label,
  chosen,
  onChoose,
  children,
}: {
  filter: JobRunFilter;
  label: string;
  chosen: JobRunFilter | undefined;
  onChoose: ((filter: JobRunFilter) => void) | undefined;
  children: ReactNode;
}) =>
  onChoose === undefined ? (
    <p className={FIGURE}>{children}</p>
  ) : (
    <Button
      variant="ghost"
      size="sm"
      aria-label={label}
      pressed={chosen === filter}
      className={cn(
        FIGURE,
        "-mx-2 h-auto py-1",
        chosen !== undefined && chosen !== filter ? "opacity-60" : "",
      )}
      onClick={() => {
        onChoose(filter);
      }}
    >
      {children}
    </Button>
  );

Figure.displayName = "JobRunMixFigure";

/**
 * Puts each run of words from a counted line in a quiet span of its own, so the words sit beside
 * the number wherever the language puts them.
 *
 * @param parts - The words and the number, in the language's order.
 * @returns The line to draw.
 */
const besideTheNumber = (parts: readonly ReactNode[]): ReactNode[] =>
  parts.map((part, at) =>
    typeof part === "string" ? (
      <span key={at.toString()} className="text-sm text-muted">
        {part.trim()}
      </span>
    ) : (
      <Fragment key={at.toString()}>{part}</Fragment>
    ),
  );

/**
 * How the job runs stand, in one line: how many are running now, with a dot that breathes while any
 * are, and how many completed cleanly, completed with issues, failed and stopped, then how many of
 * those that finished succeeded, which a run with issues did.
 * A thin bar beneath splits the finished runs by how they ended, so a run of failures shows as red
 * at a glance rather than as a number to read.
 *
 * @param running - How many are running now, left out where that is not being told.
 * @param completed - How many completed without recording an issue.
 * @param withIssues - How many completed but recorded issues along the way, left out where runs are
 *   only told apart by whether they failed.
 * @param failed - How many failed.
 * @param stopped - How many were stopped.
 * @param extra - One more figure set beside the counts, such as the slowest run.
 * @param chosen - Which runs are listed beside it, where the list is narrowed to one status.
 * @param onChoose - Told which runs to list once a count is pressed, where the counts can be.
 */
const JobRunMix = ({
  running,
  completed,
  withIssues,
  failed,
  stopped,
  extra,
  chosen,
  onChoose,
}: JobRunMixProps) => {
  const issues = withIssues ?? 0;
  const counts = { completed, withIssues: issues, failed, stopped };
  const segments = SEGMENTS.filter(
    (segment) => segment.id !== "withIssues" || withIssues !== undefined,
  );
  const finished = completed + issues + failed + stopped;
  const succeeded = finished === 0 ? null : Math.round(((completed + issues) / finished) * 100);

  return (
    <section
      aria-label={t("screens.observabilityPage.jobRunMix.howTheJobRunsStand")}
      className="flex flex-col gap-3 px-1"
    >
      <div className="flex flex-wrap items-center gap-x-6 gap-y-2">
        {running === undefined ? null : (
          <Figure
            filter="running"
            label={t("screens.observabilityPage.jobRunMix.countRunningNow", { count: running })}
            chosen={chosen}
            onChoose={onChoose}
          >
            <span
              aria-hidden
              className={cn(
                "size-2 rounded-full",
                running > 0 ? "animate-pulse bg-busy" : "bg-text-muted/50",
              )}
            />
            {besideTheNumber(
              tParts(
                "screens.observabilityPage.jobRunMix.countRunningNow",
                {
                  count: (
                    <span className="text-lg font-semibold tabular-nums text-text">
                      <FormattedNumber value={running} />
                    </span>
                  ),
                },
                running,
              ),
            )}
          </Figure>
        )}

        {segments.map((segment) => (
          <Figure
            key={segment.id}
            filter={segment.id}
            label={t(segment.counted, { count: counts[segment.id] })}
            chosen={chosen}
            onChoose={onChoose}
          >
            <span aria-hidden className={cn("size-2 rounded-full", segment.dot)} />
            {besideTheNumber(
              tParts(
                segment.counted,
                {
                  count: (
                    <span
                      className={cn(
                        "text-lg font-semibold tabular-nums",
                        segment.id === "failed" && failed > 0
                          ? "text-error"
                          : segment.id === "withIssues" && issues > 0
                            ? "text-warning"
                            : "text-text",
                      )}
                    >
                      <FormattedNumber value={counts[segment.id]} />
                    </span>
                  ),
                },
                counts[segment.id],
              ),
            )}
          </Figure>
        ))}

        {extra === undefined ? null : (
          <p className="flex items-center gap-2">
            <span className="text-sm text-muted">{extra.label}</span>
            <span className="text-lg font-semibold tabular-nums text-text">{extra.value}</span>
          </p>
        )}

        {succeeded === null ? null : (
          <p className="ms-auto flex items-center gap-2">
            {besideTheNumber(
              tParts("screens.observabilityPage.jobRunMix.succeededPercent", {
                percent: (
                  <span className="text-lg font-semibold tabular-nums text-text">
                    <FormattedNumber value={succeeded} suffix="%" />
                  </span>
                ),
              }),
            )}
          </p>
        )}
      </div>

      <div
        role="img"
        aria-label={
          withIssues === undefined
            ? t(
                "screens.observabilityPage.jobRunMix.completedCompletedFailedFailedStoppedStopped",
                {
                  completed: completed.toString(),
                  failed: failed.toString(),
                  stopped: stopped.toString(),
                },
              )
            : t("screens.observabilityPage.jobRunMix.completedWithIssuesFailedStopped", {
                completed: completed.toString(),
                withIssues: withIssues.toString(),
                failed: failed.toString(),
                stopped: stopped.toString(),
              })
        }
        className="flex h-1.5 w-full gap-0.5 overflow-hidden rounded-full bg-[var(--color-track)]"
      >
        {finished === 0
          ? null
          : segments.map((segment) =>
              counts[segment.id] === 0 ? null : (
                <span
                  key={segment.id}
                  className={cn("h-full transition-[flex-grow] duration-500", segment.dot)}
                  style={{ flexGrow: counts[segment.id] }}
                />
              ),
            )}
      </div>
    </section>
  );
};

JobRunMix.displayName = "JobRunMix";

export { JobRunMix };
