import { cn } from "@ValenceLabs/core/functions/cn";
import type { ExplicitMarkProps } from "@ValenceScreens/components/ExplicitMark/ExplicitMark.types";
import { t } from "@ValenceI18n/t";

/**
 * The small E set beside a song or an album whose tags say it is explicit — the mark people already
 * know from every other music app, so it needs no explaining.
 *
 * @param className - Extra classes for the caller's own layout.
 */
const ExplicitMark = ({ className }: ExplicitMarkProps) => (
  <span
    role="img"
    aria-label={t("screens.explicitMark.explicit")}
    title={t("screens.explicitMark.explicit")}
    className={cn(
      "inline-flex size-4 shrink-0 items-center justify-center rounded-xs bg-muted text-[0.625rem] font-bold leading-none text-surface",
      className,
    )}
  >
    {t("common.e")}
  </span>
);

ExplicitMark.displayName = "ExplicitMark";

export { ExplicitMark };
