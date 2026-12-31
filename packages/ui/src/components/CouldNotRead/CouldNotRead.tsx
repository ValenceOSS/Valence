import { Button } from "@ValenceUI/Button";
import { Icon } from "@ValenceUI/Icon";
import { cn } from "@ValenceUI/cn";
import {
  RefreshCw as RefreshCwIcon,
  TriangleAlert as TriangleAlertIcon,
} from "@keyline-icons/react";
import type { CouldNotReadProps } from "@ValenceUI/CouldNotRead.types";
import { t } from "@ValenceI18n/t";

/**
 * Says that something could not be read, and offers to try again.
 *
 * It is the third state a panel needs and the one that was missing. A panel reading from the server
 * has three answers, not two: it is still reading, there is nothing there, or it could not find out.
 * Where the third was drawn as the second — an empty shelf for a refused session or a server that is
 * down — somebody was told there is nothing rather than that nobody knows, which is a different fact
 * and points at a different fix.
 *
 * Trying again is offered rather than merely described because most of what puts a panel here passes:
 * a request that timed out, a server part way through starting, a network that dropped. Where it does
 * not pass, pressing it costs nothing.
 *
 * @param said - The sentence saying what could not be read, such as `Your library could not be read.`
 * @param why - Why, where the server said — a site rate limiting or unreachable — in place of the
 *   guess that the server itself may be unreachable.
 * @param onTryAgain - Asked to read it again.
 * @param isTryingAgain - Whether that is happening now, which the button shows rather than the panel.
 * @param className - Extra classes for the caller's own layout.
 */
const CouldNotRead = ({
  said,
  why = null,
  onTryAgain,
  isTryingAgain = false,
  className,
}: CouldNotReadProps) => (
  <div
    role="alert"
    className={cn(
      "flex flex-col items-center gap-5 px-6 py-20 text-center",
      "in-[.valence-card-face]:h-full in-[.valence-card-face]:min-h-0 in-[.valence-card-face]:justify-center in-[.valence-card-face]:gap-3 in-[.valence-card-face]:py-8",
      className,
    )}
  >
    <span
      className={cn(
        "flex size-20 items-center justify-center rounded-[1.375rem] border border-[var(--surface-line)] bg-[var(--card-face)]",
        "shadow-[inset_0_1px_0_color-mix(in_oklab,var(--color-text)_7%,transparent),var(--shadow-raised)]",
        "in-[.valence-card-face]:size-12 in-[.valence-card-face]:rounded-[0.875rem]",
      )}
    >
      <Icon
        of={TriangleAlertIcon}
        size={40}
        tone="danger"
        className="in-[.valence-card-face]:size-6"
      />
    </span>

    <div className="flex max-w-md flex-col gap-2">
      <h2 className="font-display text-2xl font-medium tracking-tight text-text in-[.valence-card-face]:font-sans in-[.valence-card-face]:text-sm in-[.valence-card-face]:font-medium in-[.valence-card-face]:tracking-normal">
        {said}
      </h2>

      <p className="text-text-muted in-[.valence-card-face]:text-[0.8125rem]">
        {why ?? t("ui.couldNotRead.theServerMayBeUnreachable")}
      </p>
    </div>

    <Button
      variant="secondary"
      isLoading={isTryingAgain}
      onClick={onTryAgain}
      className="mt-1 in-[.valence-card-face]:mt-0"
    >
      <Icon of={RefreshCwIcon} size={16} />
      {t("common.tryAgain")}
    </Button>
  </div>
);

CouldNotRead.displayName = "CouldNotRead";

export { CouldNotRead };
