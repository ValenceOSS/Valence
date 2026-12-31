import { translateMessageIfAny } from "@ValenceI18n/translateMessageIfAny";
import { translateMessage } from "@ValenceI18n/translateMessage";
import { t } from "@ValenceI18n/t";
import { useCallback, useEffect, useMemo, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Pause as PauseFilledIcon, Play as PlayFilledIcon } from "@keyline-icons/react/fill";
import { FormattedNumber } from "@ValenceLabs/core/components/FormattedNumber/FormattedNumber";
import { Badge } from "@ValenceLabs/core/components/Badge/Badge";
import { Button } from "@ValenceLabs/core/components/Button/Button";
import { Dialog } from "@ValenceLabs/core/components/Dialog/Dialog";
import { DialogContent } from "@ValenceLabs/core/components/DialogContent/DialogContent";
import { DialogFooter } from "@ValenceLabs/core/components/DialogFooter/DialogFooter";
import { DialogHeader } from "@ValenceLabs/core/components/DialogHeader/DialogHeader";
import { DialogSubtitle } from "@ValenceLabs/core/components/DialogSubtitle/DialogSubtitle";
import { DialogTitle } from "@ValenceLabs/core/components/DialogTitle/DialogTitle";
import { Tab } from "@ValenceLabs/core/components/Tab/Tab";
import { TabList } from "@ValenceLabs/core/components/TabList/TabList";
import { TabPanel } from "@ValenceLabs/core/components/TabPanel/TabPanel";
import { Tabs } from "@ValenceLabs/core/components/Tabs/Tabs";
import { OBSERVABILITY_VIEWS } from "@ValenceClient/admin/ObservabilitySearchSchema";
import { setQueueConcurrency, setQueuePaused } from "@ValenceClient/admin/fetchAdmin";
import { adminQueries } from "@ValenceClient/query/adminQueries";
import { useObservabilitySearch } from "@ValenceScreens/admin/useObservabilitySearch";
import { Card } from "@ValenceLabs/core/components/Card/Card";
import { JobRunner } from "@ValenceScreens/components/AdminArea/components/JobRunner/JobRunner";
import { JobSchedulePage } from "@ValenceScreens/components/AdminArea/components/JobSchedulePage/JobSchedulePage";
import { JobHealth } from "@ValenceScreens/components/ObservabilityPage/components/JobHealth/JobHealth";
import { JobHistory } from "@ValenceScreens/components/ObservabilityPage/components/JobHistory/JobHistory";
import { JobTraceDialog } from "@ValenceScreens/components/ObservabilityPage/components/JobTraceDialog/JobTraceDialog";
import { LogExplorer } from "@ValenceScreens/components/ObservabilityPage/components/LogExplorer/LogExplorer";
import { QUEUE_CONCURRENCY_CHOICES } from "@ValenceScreens/components/ObservabilityPage/QUEUE_CONCURRENCY_CHOICES";
import { ButtonContainer } from "@ValenceLabs/core/components/ButtonContainer/ButtonContainer";
import { ButtonSplit } from "@ValenceLabs/core/components/ButtonSplit/ButtonSplit";
import { DropdownRadioGroup } from "@ValenceLabs/core/components/DropdownRadioGroup/DropdownRadioGroup";
import { DropdownRadioItem } from "@ValenceLabs/core/components/DropdownRadioItem/DropdownRadioItem";
import type {
  ObservabilitySearch,
  ObservabilityView,
} from "@ValenceClient/admin/ObservabilitySearchSchema";
import type { ObservabilityPageProps } from "@ValenceScreens/components/ObservabilityPage/ObservabilityPage.types";

/**
 * Whether a string the tab row handed back actually names one of this page's views.
 *
 * @param value - What was chosen.
 * @returns Whether it names a view.
 */
const isView = (value: string): value is ObservabilityView =>
  OBSERVABILITY_VIEWS.some((view) => view === value);

/**
 * Everything the server has to say about itself, on one page: the jobs it has run, the log, how the
 * jobs are doing and how to run and schedule them. With the log and the jobs together, an operator
 * asking "why did the scan fail" never has to carry a job's id from one page to another.
 *
 * It is one card, like the other admin pages, and nothing inside it is a card: its sections are laid
 * flat within it, because it is a working surface for reading a great deal at once. The four views are its tabs. Anything that names a job — a line in the log, a row in
 * the runs — can open that job's trace, and a run can open the log narrowed to it; the two are
 * different ways to look at the same records.
 *
 * The queue's own state and controls stay in the heading, because pausing the queue is the thing an
 * operator wants within reach from whichever view they are looking at.
 *
 * @param definitions - The jobs the server offers.
 * @param libraries - The libraries, of which this server's own are the ones a job can be run against
 *   and its logs read for; a linked server's run their jobs there.
 * @param progress - What is running now, by library.
 * @param monitor - The latest readings, or null before any have arrived.
 * @param viewingJobKind - The job whose schedule is open, if any.
 * @param schedules - What makes each job run on its own.
 * @param schedulesTimezone - The zone a clock trigger is read in.
 * @param search - What the address says: which view is open, and what each is narrowed to.
 * @param onSearchChange - Told each change, to write into the address.
 * @param onRun - Called with the job to start, the libraries to start it on for one that takes them,
 *   and the parts to clear for the one that clears them.
 * @param onStop - Called with the job to stop.
 * @param onOpenSchedule - Called with the job whose schedule is to be opened.
 * @param onCloseSchedule - Called on going back to the list.
 * @param onAddTrigger - Called with a job and a trigger to add to it.
 * @param onRemoveTrigger - Called with a job and the trigger to remove from it.
 */
const ObservabilityPage = ({
  definitions,
  libraries: everyLibrary,
  progress,
  monitor,
  viewingJobKind,
  schedules,
  schedulesTimezone = null,
  search: given = {},
  onSearchChange,
  onRun,
  onStop,
  onOpenSchedule,
  onCloseSchedule,
  onAddTrigger,
  onRemoveTrigger,
}: ObservabilityPageProps) => {
  const [search, hold] = useObservabilitySearch(given, onSearchChange);
  const update = useCallback(
    (change: ObservabilitySearch) => {
      const isOnlyMovingAbout = Object.keys(change).every((key) =>
        ["view", "rpage", "hpage"].includes(key),
      );

      hold(isOnlyMovingAbout ? change : { ...change, rpage: undefined, hpage: undefined });
    },
    [hold],
  );
  const view = search.view ?? "jobs";
  const [tracing, setTracing] = useState<string | null>(null);
  const working = useMemo(() => monitor?.queue.jobs ?? [], [monitor]);
  const libraries = useMemo(
    () => everyLibrary.filter((library) => (library.linkedServerId ?? null) === null),
    [everyLibrary],
  );
  const failures = useQuery(adminQueries.recentFailures()).data?.total ?? 0;
  const cache = useQueryClient();
  const isQueuePaused = monitor?.queue.paused ?? false;

  useEffect(() => {
    void cache.invalidateQueries({ queryKey: adminQueries.jobHistory({}).queryKey.slice(0, 2) });
  }, [cache, isQueuePaused]);
  const viewing =
    viewingJobKind === null
      ? null
      : (definitions.find((definition) => definition.kind === viewingJobKind) ?? null);

  const showLogFor = useCallback(
    (jobId: string) => {
      setTracing(null);
      update({
        view: "logs",
        q: `job:${jobId}`,
        range: "all",
        from: undefined,
        until: undefined,
        sort: undefined,
      });
    },
    [update],
  );

  return (
    <div className="flex flex-col gap-4">
      <Dialog
        label={translateMessageIfAny(viewing?.label) ?? t("screens.observabilityPage.schedule")}
        open={viewing !== null}
        onOpenChange={(open) => {
          if (!open) {
            onCloseSchedule();
          }
        }}
      >
        {viewing === null ? null : (
          <>
            <DialogHeader close closeLabel={t("common.close")}>
              <DialogTitle>{translateMessage(viewing.label)}</DialogTitle>
              <DialogSubtitle>{translateMessage(viewing.description)}</DialogSubtitle>
            </DialogHeader>

            <DialogContent>
              <JobSchedulePage
                triggers={schedules.get(viewing.kind) ?? []}
                onAdd={(trigger) => {
                  onAddTrigger(viewing.kind, trigger);
                }}
                onRemove={(triggerId) => {
                  onRemoveTrigger(viewing.kind, triggerId);
                }}
                timezone={schedulesTimezone}
              />
            </DialogContent>

            <DialogFooter dismiss={{ label: t("common.cancel"), onChoose: onCloseSchedule }} />
          </>
        )}
      </Dialog>

      <JobTraceDialog
        jobRunId={tracing}
        definitions={definitions}
        onClose={() => {
          setTracing(null);
        }}
        onOpenInLogs={showLogFor}
      />

      <Tabs
        value={view}
        onValueChange={(next) => {
          if (isView(next)) {
            update({ view: next === "jobs" ? undefined : next });
          }
        }}
      >
        <Card
          title={t("common.jobsLogs")}
          actions={
            <>
              <span className="text-xs text-muted">
                {monitor === null ? (
                  "—"
                ) : (
                  <>
                    <FormattedNumber value={monitor.queue.running} suffix=" running" /> ·{" "}
                    <FormattedNumber value={monitor.queue.queued} suffix=" waiting" />
                    {failures === 0 ? null : (
                      <>
                        {" "}
                        ·{" "}
                        <Button
                          variant="link"
                          size="xs"
                          aria-label={t("screens.observabilityPage.showTheJobsThatFailedIn")}
                          onClick={() => {
                            update({
                              view: "jobs",
                              rstatus: "failed",
                              range: "24h",
                              rq: undefined,
                              from: undefined,
                              until: undefined,
                            });
                          }}
                        >
                          <span className="text-xs text-error">
                            <FormattedNumber value={failures} suffix=" failed" />
                          </span>
                        </Button>
                      </>
                    )}
                  </>
                )}
              </span>

              {monitor === null ? null : (
                <>
                  {monitor.queue.paused ? (
                    <Badge size="sm" tone="warning">
                      {t("common.paused")}
                    </Badge>
                  ) : null}

                  <Button
                    variant="secondary"
                    size="xs"
                    icon={monitor.queue.paused ? PlayFilledIcon : PauseFilledIcon}
                    onClick={() => {
                      void setQueuePaused(!monitor.queue.paused);
                    }}
                  >
                    <ButtonContainer>
                      {monitor.queue.paused ? t("common.resume") : t("common.pause")}
                      <span className="text-muted">
                        {`· ${monitor.queue.concurrency.toString()}${t("screens.observabilityPage.queueConcurrency.atATime")}`}
                      </span>
                      <ButtonSplit
                        label={t("screens.observabilityPage.queueConcurrency.jobsAtOnce")}
                      >
                        <DropdownRadioGroup
                          value={monitor.queue.concurrency.toString()}
                          onValueChange={(id: string) => {
                            void setQueueConcurrency(Math.max(1, Number(id)));
                          }}
                        >
                          {QUEUE_CONCURRENCY_CHOICES.map((choice) => (
                            <DropdownRadioItem key={choice.id} value={choice.id} closeOnClick>
                              {choice.label}
                            </DropdownRadioItem>
                          ))}
                        </DropdownRadioGroup>
                        <p className="max-w-56 px-2.5 py-1.5 text-xs leading-relaxed text-muted">
                          {t(
                            "screens.observabilityPage.queueConcurrency.moreJobsAtOnceFinishesBackground",
                          )}
                        </p>
                      </ButtonSplit>
                    </ButtonContainer>
                  </Button>
                </>
              )}
            </>
          }
          tabs={
            <TabList label={t("common.sections")} look="underline" size="sm">
              <Tab value="jobs">{t("common.jobs")}</Tab>
              <Tab value="logs">{t("screens.observabilityPage.logs")}</Tab>
              <Tab value="health">{t("screens.observabilityPage.health")}</Tab>
              <Tab value="run">{t("screens.observabilityPage.runSchedule")}</Tab>
            </TabList>
          }
        >
          <TabPanel value="jobs">
            <JobHistory
              definitions={definitions}
              libraries={libraries}
              working={working}
              search={search}
              onSearchChange={update}
              onViewLogs={showLogFor}
              onTrace={setTracing}
            />
          </TabPanel>

          <TabPanel value="logs">
            <LogExplorer
              definitions={definitions}
              search={search}
              onSearchChange={update}
              onTraceJob={setTracing}
            />
          </TabPanel>

          <TabPanel value="health">
            <JobHealth definitions={definitions} search={search} onSearchChange={update} />
          </TabPanel>

          <TabPanel value="run">
            <JobRunner
              working={working}
              definitions={definitions}
              libraries={libraries}
              progress={progress}
              schedules={schedules}
              timezone={schedulesTimezone}
              onRun={onRun}
              onStop={onStop}
              onOpenSchedule={onOpenSchedule}
            />
          </TabPanel>
        </Card>
      </Tabs>
    </div>
  );
};

ObservabilityPage.displayName = "ObservabilityPage";

export { ObservabilityPage };
