import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion, useReducedMotionConfig } from "motion/react";
import { Button } from "@ValenceLabs/core/components/Button/Button";
import { NoticeCard } from "@ValenceScreens/components/NoticeCard/NoticeCard";
import { Spinner } from "@ValenceLabs/core/components/Spinner/Spinner";
import { StepTrail } from "@ValenceScreens/components/StepTrail/StepTrail";
import { describeScanPhase } from "@ValenceScreens/components/AdminArea/describeScanPhase";
import { describeQueueKind } from "@ValenceScreens/components/AdminArea/describeQueueKind";
import { summariseProgress } from "@ValenceScreens/components/AdminArea/components/JobRunner/summariseProgress";
import type { StepTrailStep } from "@ValenceScreens/components/StepTrail/StepTrail.types";
import type { WorkUnderWayProps } from "@ValenceScreens/components/AdminArea/components/WorkUnderWay/WorkUnderWay.types";
import { ScrollArea } from "@ValenceLabs/core/components/ScrollArea/ScrollArea";
import { t } from "@ValenceI18n/t";
import { translateMessage } from "@ValenceI18n/translateMessage";

/**
 * What Valence is working on, kept in the corner of every admin page so nobody has to go looking: a
 * notice saying how many jobs are running and waiting, and inside it each job as a step, with the
 * stage it has reached, the file it is on, and how far through it is where it counts. Work the
 * media service does is named in words, with the file it is working on beneath. It can be
 * tucked away to a round button holding only a spinner, which widens to say what it is while it
 * is pointed at or focused, the card springing down into it and back out again, and starts
 * that way. Open, it blurs the page behind it, and a press anywhere but the card, or Escape, tucks
 * it away again. It is gone altogether while nothing is running. Where it sits is the caller's.
 *
 * @param working - The jobs the server is running or has waiting.
 * @param progress - What each running job reports about how far it has got.
 * @param definitions - The jobs the server knows, for what each is called.
 * @param libraries - The libraries, for naming the one a job is working on.
 */
const WorkUnderWay = ({ working, progress, definitions, libraries }: WorkUnderWayProps) => {
  const [isTucked, setIsTucked] = useState(true);
  const [isPointedAt, setIsPointedAt] = useState(false);
  const card = useRef<HTMLDivElement>(null);
  const isStill = useReducedMotionConfig() === true;
  const jobs = working.filter((job) => job.state === "running" || job.state === "queued");
  const running = jobs.filter((job) => job.state === "running").length;
  const waiting = jobs.length - running;
  const entries = [...progress.values()];

  const steps = jobs.map((job): StepTrailStep => {
    const definition = definitions.find((one) => one.kind === job.kind);
    const library = libraries.find((one) => one.id === job.subject || one.name === job.subject);
    const theirs = entries.filter(
      (entry) =>
        entry.kind === job.kind && (library === undefined || entry.libraryId === library.id),
    );
    const summary = job.state === "running" ? summariseProgress(theirs) : null;
    const name =
      definition === undefined ? describeQueueKind(job.kind) : translateMessage(definition.label);
    const file = definition === undefined && job.subject !== "" ? job.subject : null;
    const said = [
      summary?.phase === null || summary?.phase === undefined
        ? null
        : describeScanPhase(summary.phase),
      summary?.item ?? file,
    ].filter((part) => part !== null);

    return {
      id: job.id.toString(),
      label: library === undefined || job.subject === "" ? name : `${name} · ${library.name}`,
      detail:
        job.state === "queued"
          ? [t("screens.adminArea.workUnderWay.waitingItsTurn"), file]
              .filter((part) => part !== null)
              .join(" · ")
          : said.join(" · ") || undefined,
      mark: job.state === "running" ? "current" : "waiting",
      ...(summary === null || summary.processed === null || summary.total === null
        ? {}
        : {
            aside: {
              kind: "badge" as const,
              tone: "quiet" as const,
              text: t("screens.importWizard.runProgress.processedOfTotal", {
                processed: summary.processed.toLocaleString(),
                total: summary.total.toLocaleString(),
              }),
            },
          }),
    };
  });

  const title = t("screens.adminArea.workUnderWay.workingOn", { count: jobs.length });
  const isOpen = !isTucked && jobs.length > 0;

  useEffect(() => {
    if (!isOpen) {
      return undefined;
    }

    const tuckFromOutside = (event: PointerEvent) => {
      if (event.target instanceof Node && card.current?.contains(event.target) !== true) {
        setIsTucked(true);
      }
    };
    const tuckOnEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setIsTucked(true);
      }
    };

    document.addEventListener("pointerdown", tuckFromOutside);
    document.addEventListener("keydown", tuckOnEscape);

    return () => {
      document.removeEventListener("pointerdown", tuckFromOutside);
      document.removeEventListener("keydown", tuckOnEscape);
    };
  }, [isOpen]);
  const morph = isStill
    ? { duration: 0 }
    : { type: "spring" as const, bounce: 0.35, duration: 0.55 };

  return (
    <>
      <AnimatePresence>
        {isOpen ? (
          <motion.div
            key="blur"
            aria-hidden
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: isStill ? 0 : 0.25, ease: "easeOut" }}
            className="pointer-events-none fixed inset-0 -z-10 bg-[color-mix(in_oklab,var(--color-surface)_35%,transparent)] backdrop-blur-md"
          />
        ) : null}
      </AnimatePresence>

      <AnimatePresence>
        {jobs.length === 0 ? null : (
          <motion.div
            key="work"
            initial={isStill ? false : { opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={isStill ? { opacity: 0 } : { opacity: 0, y: 12 }}
            transition={{ duration: 0.22, ease: [0.23, 1, 0.32, 1] }}
            className="flex flex-col items-end"
          >
            <AnimatePresence mode="popLayout" initial={false}>
              {isTucked ? (
                <motion.div
                  key="pill"
                  layoutId="work-under-way"
                  className="pointer-events-auto"
                  transition={morph}
                  initial={isStill ? false : { opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                >
                  <Button
                    variant="secondary"
                    size="xl"
                    label={title}
                    aria-label={title}
                    tooltip={false}
                    onClick={() => {
                      setIsPointedAt(false);
                      setIsTucked(false);
                    }}
                    onPointerEnter={() => {
                      setIsPointedAt(true);
                    }}
                    onPointerLeave={() => {
                      setIsPointedAt(false);
                    }}
                    onFocus={() => {
                      setIsPointedAt(true);
                    }}
                    onBlur={() => {
                      setIsPointedAt(false);
                    }}
                    className="gap-0 px-2.5"
                  >
                    <Spinner size="md" label={title} />
                    <motion.span
                      aria-hidden
                      initial={false}
                      animate={{
                        width: isPointedAt ? "auto" : 0,
                        opacity: isPointedAt ? 1 : 0,
                        marginLeft: isPointedAt ? 10 : 0,
                      }}
                      transition={morph}
                      className="overflow-hidden whitespace-nowrap text-sm font-medium"
                    >
                      {title}
                    </motion.span>
                  </Button>
                </motion.div>
              ) : (
                <motion.div
                  key="card"
                  ref={card}
                  layoutId="work-under-way"
                  className="pointer-events-auto"
                  transition={morph}
                  style={{ borderRadius: 16 }}
                  initial={isStill ? false : { opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                >
                  <NoticeCard
                    tone="working"
                    title={title}
                    tags={[
                      ...(running === 0
                        ? []
                        : [t("screens.cacheBreakdown.cacheRows.running", { count: running })]),
                      ...(waiting === 0
                        ? []
                        : [t("screens.adminArea.workUnderWay.waiting", { count: waiting })]),
                    ]}
                    onDismiss={() => {
                      setIsTucked(true);
                    }}
                  >
                    <ScrollArea
                      label={t("screens.adminArea.workUnderWay.whatValenceIsDoing")}
                      maxHeight="45vh"
                    >
                      <StepTrail
                        label={t("screens.adminArea.workUnderWay.whatValenceIsDoing")}
                        steps={steps}
                      />
                    </ScrollArea>
                  </NoticeCard>
                </motion.div>
              )}
            </AnimatePresence>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
};

WorkUnderWay.displayName = "WorkUnderWay";

export { WorkUnderWay };
