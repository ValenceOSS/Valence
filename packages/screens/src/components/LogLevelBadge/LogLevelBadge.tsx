import {
  Bug as BugIcon,
  CircleX as CircleXIcon,
  Info as InfoIcon,
  TriangleAlert as TriangleAlertIcon,
} from "@keyline-icons/react/fill";
import { Badge } from "@ValenceLabs/core/components/Badge/Badge";
import type { BadgeTone } from "@ValenceLabs/core/components/Badge/Badge.types";
import type { Glyph } from "@ValenceLabs/core/components/Glyph/Glyph";
import type { LogLevel } from "@ValenceContracts/schemas/Log";
import type { LogLevelBadgeProps } from "@ValenceScreens/components/LogLevelBadge/LogLevelBadge.types";
import { t } from "@ValenceI18n/t";

const LOOKS: Record<LogLevel, { label: string; tone: BadgeTone; icon: Glyph }> = {
  debug: { label: t("screens.admin.describeLogLevel.debug"), tone: "quiet", icon: BugIcon },
  info: { label: t("screens.admin.describeLogLevel.info"), tone: "quiet", icon: InfoIcon },
  warn: {
    label: t("screens.adminArea.announcementCard.warning"),
    tone: "warning",
    icon: TriangleAlertIcon,
  },
  error: { label: t("screens.logLevelBadge.error"), tone: "error", icon: CircleXIcon },
};

/**
 * How serious one log record is, as a badge with the level in words and its own mark beside them,
 * so a row of them reads the same way as every other status badge in the admin area.
 *
 * @param level - How serious the record is.
 * @param className - Extra classes for the caller's own layout.
 */
const LogLevelBadge = ({ level, className }: LogLevelBadgeProps) => {
  const look = LOOKS[level];

  return (
    <Badge
      size="sm"
      tone={look.tone}
      icon={look.icon}
      {...(className === undefined ? {} : { className })}
    >
      {look.label}
    </Badge>
  );
};

LogLevelBadge.displayName = "LogLevelBadge";

export { LogLevelBadge };
