import { useState } from "react";
import { createPortal } from "react-dom";
import { Bell as BellIcon } from "@keyline-icons/react/fill";
import { Button } from "@ValenceLabs/core/components/Button/Button";
import { Popover } from "@ValenceLabs/core/components/Popover/Popover";
import { ADMIN_NOTICES } from "@ValenceScreens/components/AdminPage/ADMIN_NOTICES";
import { useBarSlot } from "@ValenceScreens/components/AdminPage/useBarSlot";
import { ConcernList } from "@ValenceScreens/components/AdminArea/components/ConcernList/ConcernList";
import type { ConcernsBellProps } from "@ValenceScreens/components/AdminArea/components/ConcernsBell/ConcernsBell.types";
import { t } from "@ValenceI18n/t";

const COUNTED_UP_TO = 9;

/**
 * A bell in the bar along the top of the admin area, counting what needs a person, with the list of
 * it behind it. Opening a concern's panel closes the list.
 *
 * @param concerns - What is wrong, worst first.
 * @param onOpenPanel - Called with the panel a concern is dealt with in, and what to narrow it to
 *   where the concern says.
 * @param onDismiss - Called with a concern somebody dismissed.
 */
const ConcernsBell = ({ concerns, onOpenPanel, onDismiss }: ConcernsBellProps) => {
  const slot = useBarSlot(ADMIN_NOTICES);
  const [isOpen, setOpen] = useState(false);

  if (slot === null) {
    return null;
  }

  return createPortal(
    <Popover
      label={t("common.needsAttention")}
      title={t("common.needsAttention")}
      side="bottom"
      align="end"
      open={isOpen}
      onOpenChange={setOpen}
      className="w-[26rem] max-w-[calc(100vw-2rem)]"
      trigger={
        <Button
          variant="ghost"
          size="sm"
          icon={BellIcon}
          label={t("common.needsAttention")}
          count={concerns.length}
          countMax={COUNTED_UP_TO}
          countLabel={t("screens.adminArea.concernsBell.countNeedAttention", {
            count: concerns.length,
          })}
        />
      }
    >
      {concerns.length === 0 ? (
        <p className="px-1 pb-1 text-sm text-muted">
          {t("screens.adminArea.concernsBell.allClear")}
        </p>
      ) : (
        <ConcernList
          concerns={concerns}
          onOpenPanel={(panel, search) => {
            setOpen(false);
            onOpenPanel(panel, search);
          }}
          onDismiss={onDismiss}
        />
      )}
    </Popover>,
    slot,
  );
};

ConcernsBell.displayName = "ConcernsBell";

export { ConcernsBell };
