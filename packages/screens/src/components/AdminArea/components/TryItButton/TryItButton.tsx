import { Check as CheckIcon, X as XIcon } from "@keyline-icons/react/fill";
import { Button } from "@ValenceLabs/core/components/Button/Button";
import { Icon } from "@ValenceLabs/core/components/Icon/Icon";
import type { TryItButtonProps } from "@ValenceScreens/components/AdminArea/components/TryItButton/TryItButton.types";
import { t } from "@ValenceI18n/t";

/**
 * Tries something before it is kept, and says how it went on the button itself: a spinner while it
 * is being tried, then a tick or a cross. Why it failed belongs beside the dialog's own buttons,
 * where whoever pressed this is already looking.
 *
 * @param isTrying - Whether it is being tried now.
 * @param verdict - How the last try went, or null where there is none still standing.
 * @param isDisabled - Whether something else is under way.
 * @param onTry - Called to try it.
 */
const TryItButton = ({ isTrying, verdict, isDisabled = false, onTry }: TryItButtonProps) => (
  <Button variant="secondary" disabled={isDisabled} loading={isTrying} onClick={onTry}>
    {verdict === null || isTrying ? null : (
      <Icon
        of={verdict === "working" ? CheckIcon : XIcon}
        className={verdict === "working" ? "text-success" : "text-error"}
      />
    )}
    {t("common.test")}
  </Button>
);

TryItButton.displayName = "TryItButton";

export { TryItButton };
