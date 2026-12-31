import { useState } from "react";
import { useChoosingAPin } from "@ValenceClient/profiles/useChoosingAPin";
import { PIN_DIGITS } from "@ValenceContracts/constants/PIN_DIGITS";
import { Dialog } from "@ValenceLabs/core/components/Dialog/Dialog";
import { DialogContent } from "@ValenceLabs/core/components/DialogContent/DialogContent";
import { DialogFooter } from "@ValenceLabs/core/components/DialogFooter/DialogFooter";
import { DialogHeader } from "@ValenceLabs/core/components/DialogHeader/DialogHeader";
import { DialogSubtitle } from "@ValenceLabs/core/components/DialogSubtitle/DialogSubtitle";
import { DialogTitle } from "@ValenceLabs/core/components/DialogTitle/DialogTitle";
import { PinField } from "@ValenceLabs/core/components/PinField/PinField";
import type { ProfilePinDialogProps } from "@ValenceScreens/components/ProfilePinDialog/ProfilePinDialog.types";
import { t } from "@ValenceI18n/t";

/**
 * Asks for a new PIN for a profile, twice, so a slip of the finger does not lock somebody out, and
 * keeps it the moment the second matches the first.
 *
 * @param name - Whose PIN it is.
 * @param why - Why the PIN is asked for, where it is asked for before something else.
 * @param isOpen - Whether it is shown.
 * @param onClose - Told to put it away.
 * @param onSave - Told the new PIN, answering whether it was kept.
 */
const ProfilePinDialog = ({ name, why, isOpen, onClose, onSave }: ProfilePinDialogProps) => {
  const choosing = useChoosingAPin();
  const [isSaving, setIsSaving] = useState(false);
  const [refusals, setRefusals] = useState(0);

  const close = () => {
    choosing.startAfresh();
    setRefusals(0);
    onClose();
  };

  const title = t("screens.householdProfiles.pinForName", { name });

  return (
    <Dialog
      label={title}
      open={isOpen}
      onOpenChange={(open) => {
        if (!open) {
          close();
        }
      }}
    >
      <DialogHeader compact>
        <DialogTitle>{title}</DialogTitle>
        {why === undefined ? null : <DialogSubtitle>{why}</DialogSubtitle>}
      </DialogHeader>

      <DialogContent>
        <PinField
          label={
            choosing.isAgain
              ? t("screens.whoIsWatching.typeThePinAgain")
              : t("screens.whoIsWatching.newPin")
          }
          length={PIN_DIGITS}
          choosing
          value={choosing.typed}
          onValueChange={choosing.type}
          onComplete={(typed) => {
            const pin = choosing.full(typed);

            if (pin === null) {
              return;
            }

            setIsSaving(true);
            void onSave(pin).then((isKept) => {
              setIsSaving(false);

              if (isKept) {
                close();

                return;
              }

              choosing.reset();
              setRefusals((made) => made + 1);
            });
          }}
          {...(choosing.isMismatched
            ? { error: t("screens.whoIsWatching.thosePinsDoNotMatch") }
            : {})}
          wrongs={refusals + choosing.misses}
          disabled={isSaving}
          autoFocus
          deleteLabel={t("common.delete")}
        />
      </DialogContent>

      <DialogFooter dismiss={{ label: t("common.cancel"), onChoose: close }} />
    </Dialog>
  );
};

ProfilePinDialog.displayName = "ProfilePinDialog";

export { ProfilePinDialog };
