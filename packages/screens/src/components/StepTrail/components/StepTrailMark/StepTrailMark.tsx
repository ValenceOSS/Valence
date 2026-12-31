import { Spinner } from "@ValenceLabs/core/components/Spinner/Spinner";
import type { SpinnerStatus } from "@ValenceLabs/core/components/Spinner/Spinner.types";
import { t } from "@ValenceI18n/t";
import type { StepTrailMarkKind } from "@ValenceScreens/components/StepTrail/StepTrail.types";
import type { StepTrailMarkProps } from "@ValenceScreens/components/StepTrail/components/StepTrailMark/StepTrailMark.types";

const WORDS: Readonly<Record<StepTrailMarkKind, string>> = {
  done: t("common.done"),
  current: t("common.running"),
  failed: t("common.failed"),
  waiting: t("common.waiting"),
  locked: t("common.waiting"),
};

const STATUSES: Readonly<Record<StepTrailMarkKind, SpinnerStatus>> = {
  done: "done",
  current: "running",
  failed: "failed",
  waiting: "pending",
  locked: "pending",
};

/**
 * The round status mark at the head of one step of a trail: done, failed, turning for the step under
 * way, and waiting for one still to come or one that waits on somebody.
 *
 * @param kind - Which of those it is.
 */
const StepTrailMark = ({ kind }: StepTrailMarkProps) => (
  <span
    aria-hidden="true"
    className="relative flex size-6 shrink-0 items-center justify-center rounded-full"
  >
    <Spinner status={STATUSES[kind]} label={WORDS[kind]} />
  </span>
);

StepTrailMark.displayName = "StepTrailMark";

export { StepTrailMark };
