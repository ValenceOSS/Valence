import { Badge } from "@ValenceLabs/core/components/Badge/Badge";
import { STATUS_BADGE_TONES } from "@ValenceScreens/requests/STATUS_BADGE_TONES";
import { HowToFix } from "@ValenceScreens/components/HowToFix/HowToFix";
import { PanelCardInfo } from "@ValenceScreens/components/PanelCardInfo/PanelCardInfo";
import type { StateWithReasonProps } from "@ValenceScreens/components/AdminArea/components/StateWithReason/StateWithReason.types";

/**
 * How something in an admin table stands, as a badge, with why a press away rather than across the
 * row: the reason, and where the docs say how to fix it, in a note beside the badge. The note's
 * button is named by the reason itself, so a screen reader hears why without opening it. Nothing
 * sits beside the badge where there is no reason to give.
 *
 * @param state - How it stands, with why and where to read how to fix it, where there are those.
 */
const StateWithReason = ({ state }: StateWithReasonProps) => (
  <span className="flex items-center gap-1.5">
    <Badge size="sm" tone={STATUS_BADGE_TONES[state.tone]}>
      {state.label}
    </Badge>

    {state.detail === null ? null : (
      <PanelCardInfo
        label={state.detail}
        detail={
          <span className="flex flex-col items-start gap-2">
            <span>{state.detail}</span>
            <HowToFix href={state.help} />
          </span>
        }
        side="top"
        align="start"
      />
    )}
  </span>
);

StateWithReason.displayName = "StateWithReason";

export { StateWithReason };
