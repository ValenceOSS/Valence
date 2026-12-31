import { z } from "zod";
import { TriangleAlert as TriangleAlertIcon } from "@keyline-icons/react/fill";
import { useZodForm } from "@ValenceClient/forms/useZodForm";
import { resetAccountPassword } from "@ValenceClient/admin/fetchAccounts";
import { Callout } from "@ValenceUI/Callout";
import { Dialog } from "@ValenceUI/Dialog";
import { DialogContent } from "@ValenceUI/DialogContent";
import { DialogFooter } from "@ValenceUI/DialogFooter";
import { DialogTitle } from "@ValenceUI/DialogTitle";
import { Form } from "@ValenceUI/Form";
import { TextField } from "@ValenceUI/TextField";
import { notify } from "@ValenceUI/notify";
import { MINIMUM_PASSWORD_LENGTH } from "@ValenceContracts/constants/MINIMUM_PASSWORD_LENGTH";
import { t } from "@ValenceI18n/t";
import type { AccountPasswordDialogProps } from "@ValenceScreens/components/AdminArea/components/AccountsPanel/components/AccountEditor/components/AccountPasswordDialog/AccountPasswordDialog.types";

const PASSWORD = z.object({
  password: z
    .string()
    .min(
      MINIMUM_PASSWORD_LENGTH,
      t("common.atLeastCountCharacters", { count: MINIMUM_PASSWORD_LENGTH }),
    ),
});

/**
 * Gives somebody else's account a new password, which signs it out on every device, typed and
 * confirmed in one step.
 *
 * @param accountId - The account.
 * @param isOpen - Whether it is showing.
 * @param onClose - Told to close.
 */
const AccountPasswordDialog = ({ accountId, isOpen, onClose }: AccountPasswordDialogProps) => {
  const form = useZodForm(PASSWORD, { password: "" }, async ({ password }, helpers) => {
    const refused = await resetAccountPassword(accountId, password);

    if (refused !== null) {
      return refused.message;
    }

    notify.worked(t("screens.adminArea.accountsPanel.passwordReset"));
    helpers.reset({ password: "" });
    onClose();

    return null;
  });

  const close = () => {
    form.reset({ password: "" });
    onClose();
  };

  return (
    <Dialog
      label={t("screens.adminArea.accountsPanel.resetThisAccountsPassword")}
      isOpen={isOpen}
      onClose={close}
    >
      <DialogTitle
        title={t("screens.adminArea.accountsPanel.resetThisAccountsPassword")}
        size="compact"
      />

      <Form
        label={t("screens.adminArea.accountsPanel.resetThisAccountsPassword")}
        onSubmit={form.submit}
        isDialog
      >
        <DialogContent>
          <div className="flex flex-col gap-4">
            <p className="text-sm leading-relaxed text-text-muted">
              {t("screens.adminArea.accountsPanel.everySessionItHoldsWillBe2")}
            </p>

            <TextField
              label={t("screens.adminArea.accountsPanel.newPassword")}
              type="password"
              {...form.text("password")}
              autoComplete="new-password"
              hasFocusOnMount
            />

            {form.problem === null ? null : (
              <Callout tone="danger" icon={TriangleAlertIcon} title={form.problem} />
            )}
          </div>
        </DialogContent>

        <DialogFooter
          dismiss={{ onChoose: close }}
          confirm={{
            label: t("screens.adminArea.accountsPanel.resetPassword"),
            isSubmit: true,
            isDestructive: true,
            isLoading: form.isSubmitting,
          }}
        />
      </Form>
    </Dialog>
  );
};

AccountPasswordDialog.displayName = "AccountPasswordDialog";

export { AccountPasswordDialog };
