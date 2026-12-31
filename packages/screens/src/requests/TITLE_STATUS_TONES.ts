import {
  CircleDashed as CircleDashedIcon,
  CircleMinus as CircleMinusIcon,
  CircleQuestion as CircleQuestionIcon,
} from "@keyline-icons/react/fill";
import type { TitleStatus } from "@ValenceContracts/schemas/AdminCatalogue";
import type { BadgeTone } from "@ValenceLabs/core/components/Badge/Badge.types";
import type { IconGlyph } from "@ValenceLabs/core/components/Icon/Icon.types";
import type { ProgressTone } from "@ValenceLabs/core/components/Progress/Progress.types";

const TITLE_STATUS_TONES: Readonly<
  Record<TitleStatus, { badge: BadgeTone; meter: ProgressTone; icon?: IconGlyph }>
> = {
  library: { badge: "success", meter: "success" },
  downloading: { badge: "working", meter: "primary" },
  queued: { badge: "pending", meter: "quiet" },
  missing: { badge: "warning", meter: "warning" },
  toApprove: { badge: "accent", meter: "info", icon: CircleQuestionIcon },
  failed: { badge: "error", meter: "error" },
  gone: { badge: "ended", meter: "quiet", icon: CircleDashedIcon },
  notFollowed: { badge: "quiet", meter: "quiet", icon: CircleMinusIcon },
};

export { TITLE_STATUS_TONES };
