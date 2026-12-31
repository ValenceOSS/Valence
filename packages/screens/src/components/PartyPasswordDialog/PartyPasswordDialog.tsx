import { useState } from "react";
import { Dialog } from "@ValenceLabs/core/components/Dialog/Dialog";
import { DialogContent } from "@ValenceLabs/core/components/DialogContent/DialogContent";
import { DialogFooter } from "@ValenceLabs/core/components/DialogFooter/DialogFooter";
import { DialogHeader } from "@ValenceLabs/core/components/DialogHeader/DialogHeader";
import { DialogSubtitle } from "@ValenceLabs/core/components/DialogSubtitle/DialogSubtitle";
import { DialogTitle } from "@ValenceLabs/core/components/DialogTitle/DialogTitle";
import { Field } from "@ValenceLabs/core/components/Field/Field";
import { Input } from "@ValenceLabs/core/components/Input/Input";
import type { PartyPasswordDialogProps } from "@ValenceScreens/components/PartyPasswordDialog/PartyPasswordDialog.types";
import { t } from "@ValenceI18n/t";

/**
 * Asks for the password on a party somebody has been invited to.
 *
 * Shown rather than refusing outright, because an invitation with a password on it is still a good
 * invitation — the person opening it has simply not been told the word yet, and being turned away
 * with no way to answer is the one outcome that helps nobody.
 *
 * A wrong answer is said plainly and the field is left as it was, so a second attempt is one key
 * away rather than a fresh trip through the link.
 *
 * @param isOpen - Whether a party is currently asking.
 * @param wasWrong - Whether the last answer given was refused.
 * @param onJoin - Called with the password offered.
 * @param onClose - Called when they give up on it.
 * @returns The dialog.
 */
const PartyPasswordDialog = ({ isOpen, wasWrong, onJoin, onClose }: PartyPasswordDialogProps) => {
  const [password, setPassword] = useState("");
  const join = () => {
    if (password.length > 0) {
      onJoin(password);
    }
  };

  return (
    <Dialog
      label={t("common.partyPasswordDialog.watchPartyPassword")}
      open={isOpen}
      onOpenChange={(open) => {
        if (!open) {
          onClose();
        }
      }}
      focusFirst
    >
      <DialogHeader>
        <DialogTitle>{t("common.partyPasswordDialog.thisWatchPartyHasAPassword")}</DialogTitle>
        <DialogSubtitle>
          {t("common.partyPasswordDialog.whoeverInvitedYouSetOneAsk")}
        </DialogSubtitle>
      </DialogHeader>

      <DialogContent>
        <Field
          label={t("common.password")}
          {...(wasWrong ? { error: t("common.partyPasswordDialog.thatIsNotThePasswordFor") } : {})}
        >
          <Input
            type="password"
            value={password}
            autoComplete="off"
            onValueChange={setPassword}
            onKeyDown={(event) => {
              if (event.key === "Enter") {
                join();
              }
            }}
          />
        </Field>
      </DialogContent>

      <DialogFooter
        dismiss={{ label: t("common.notNow"), onChoose: onClose }}
        confirm={{
          label: t("common.partyPasswordDialog.join"),
          onChoose: join,
          disabled: password.length === 0,
        }}
      />
    </Dialog>
  );
};

PartyPasswordDialog.displayName = "PartyPasswordDialog";

export { PartyPasswordDialog };
