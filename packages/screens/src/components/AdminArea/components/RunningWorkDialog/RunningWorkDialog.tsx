import { STATUS_BADGE_TONES } from "@ValenceScreens/requests/STATUS_BADGE_TONES";
import { Badge } from "@ValenceLabs/core/components/Badge/Badge";
import { Button } from "@ValenceLabs/core/components/Button/Button";
import { runQueuedJobNow } from "@ValenceClient/admin/fetchAdmin";
import { FormattedNumber } from "@ValenceLabs/core/components/FormattedNumber/FormattedNumber";
import { Dialog } from "@ValenceLabs/core/components/Dialog/Dialog";
import { DialogContent } from "@ValenceLabs/core/components/DialogContent/DialogContent";
import { DialogHeader } from "@ValenceLabs/core/components/DialogHeader/DialogHeader";
import { DialogSubtitle } from "@ValenceLabs/core/components/DialogSubtitle/DialogSubtitle";
import { DialogTitle } from "@ValenceLabs/core/components/DialogTitle/DialogTitle";
import { ScanProgressBar } from "@ValenceScreens/components/AdminArea/components/ScanProgressBar/ScanProgressBar";
import { describeQueueKind } from "@ValenceScreens/components/AdminArea/describeQueueKind";
import { describeJobStatus } from "@ValenceScreens/status/describeJobStatus";
import { tallyWork } from "@ValenceScreens/components/AdminArea/components/RunningWorkDialog/tallyWork";
import type { Job } from "@ValenceClient/admin/fetchAdmin";
import type { RunningWorkDialogProps } from "@ValenceScreens/components/AdminArea/components/RunningWorkDialog/RunningWorkDialog.types";
import { t } from "@ValenceI18n/t";

const isActive = (task: Job): boolean => task.state === "running" || task.state === "queued";

const ORDER: Readonly<Record<Job["state"], number>> = {
  running: 0,
  queued: 1,
  failed: 2,
  stopped: 3,
  finished: 4,
};

/**
 * Everything one job is doing right now: how far along it is, and each task the transcoder's queue
 * has taken on for it, running or waiting, so a job that looks like a single line can be seen for
 * the many things it is.
 *
 * @param title - What the job is called.
 * @param isOpen - Whether the dialog is showing.
 * @param progress - How far along each piece of work says it is, where it says.
 * @param tasks - The queue's tasks that belong to this job. One that is still waiting can be started
 *   now, past the limit on how many run at once and past a pause.
 * @param onClose - Called when the dialog is dismissed.
 */
const RunningWorkDialog = ({ title, isOpen, progress, tasks, onClose }: RunningWorkDialogProps) => {
  const { running, waiting, notYetQueued } = tallyWork(progress, tasks);

  const renderTask = (task: Job) => (
    <li key={task.id} className="flex items-center gap-3 py-3 first:pt-0">
      <span className="flex min-w-0 flex-1 flex-col">
        <span className="truncate text-sm text-text" title={task.subject}>
          {task.subject}
        </span>
        <span className="text-xs text-muted">{describeQueueKind(task.kind)}</span>
      </span>

      {task.state === "queued" ? (
        <>
          <Button
            variant="ghost"
            size="xs"
            aria-label={t("screens.adminArea.runningWorkDialog.runSubjectNow", {
              subject: task.subject,
            })}
            onClick={() => {
              void runQueuedJobNow(task.id);
            }}
          >
            {t("screens.adminArea.runningWorkDialog.runNow")}
          </Button>

          <Badge size="sm" tone="quiet">
            {t("common.waiting")}
          </Badge>
        </>
      ) : (
        <Badge size="sm" tone={STATUS_BADGE_TONES[describeJobStatus(task.state).tone]}>
          {describeJobStatus(task.state).label}
        </Badge>
      )}
    </li>
  );

  const ordered = [...tasks].sort((left, right) => ORDER[left.state] - ORDER[right.state]);

  return (
    <Dialog
      label={t("screens.adminArea.runningWorkDialog.whatTitleIsDoing", { title })}
      open={isOpen}
      onOpenChange={(open) => {
        if (!open) {
          onClose();
        }
      }}
    >
      <DialogHeader close closeLabel={t("common.close")}>
        <DialogTitle>{title}</DialogTitle>
        <DialogSubtitle>
          {tasks.length === 0 ? (
            t("screens.adminArea.runningWorkDialog.nothingInTheQueueIsTied")
          ) : (
            <>
              <FormattedNumber value={running} suffix=" running" /> ·{" "}
              <FormattedNumber value={waiting + notYetQueued} suffix=" waiting" />
            </>
          )}
        </DialogSubtitle>
      </DialogHeader>

      <DialogContent>
        <div className="flex flex-col gap-4">
          {progress.map((entry) => (
            <div key={entry.label} className="flex flex-col gap-1.5">
              {progress.length > 1 ? (
                <span className="text-xs text-muted">{entry.label}</span>
              ) : null}

              <ScanProgressBar
                label={entry.label}
                phase={entry.phase}
                processed={entry.processed}
                total={entry.total}
                item={entry.item ?? null}
                isStopping={entry.isStopping === true}
              />

              {entry.isStopping === true ? (
                <p className="text-xs text-muted">
                  {t("screens.adminArea.runningWorkDialog.finishingWhatItHasAlreadyStarted")}
                </p>
              ) : null}
            </div>
          ))}

          {tasks.length === 0 && notYetQueued === 0 ? null : (
            <ul className="flex flex-col divide-y divide-line">
              {ordered.filter(isActive).map(renderTask)}

              {notYetQueued === 0 ? null : (
                <li className="flex items-center gap-3 py-3">
                  <span className="min-w-0 flex-1 text-sm text-muted">
                    <FormattedNumber
                      value={notYetQueued}
                      suffix={t("screens.adminArea.runningWorkDialog.moreNotStartedYet")}
                    />
                  </span>

                  <Badge size="sm" tone="quiet">
                    {t("common.waiting")}
                  </Badge>
                </li>
              )}

              {ordered.filter((task) => !isActive(task)).map(renderTask)}
            </ul>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
};

RunningWorkDialog.displayName = "RunningWorkDialog";

export { RunningWorkDialog };
