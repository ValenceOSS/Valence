import { Badge } from "@ValenceLabs/core/components/Badge/Badge";
import type { BadgeTone } from "@ValenceLabs/core/components/Badge/Badge.types";
import { describeShowStatus } from "@ValenceClient/library/describeShowStatus";
import type { ShowStatusTone } from "@ValenceClient/library/describeShowStatus";
import type { ShowStatusBadgeProps } from "@ValenceScreens/components/ShowStatusBadge/ShowStatusBadge.types";

const TONES: Readonly<Record<ShowStatusTone, BadgeTone>> = {
  success: "success",
  busy: "working",
  accent: "accent",
  quiet: "ended",
  danger: "error",
};

/**
 * Where a show stands — coming back, finished, cancelled — as a soft status badge, or as the
 * catalogue words it when the status has no look of its own.
 *
 * @param status - The status as the catalogue words it, such as "Returning Series".
 * @param className - Extra classes for the caller's own layout.
 */
const ShowStatusBadge = ({ status, className }: ShowStatusBadgeProps) => {
  const look = describeShowStatus(status);

  return (
    <Badge tone={look === null ? "quiet" : TONES[look.tone]} soft className={className}>
      {look?.label ?? status}
    </Badge>
  );
};

ShowStatusBadge.displayName = "ShowStatusBadge";

export { ShowStatusBadge };
