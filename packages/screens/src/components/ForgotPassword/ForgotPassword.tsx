import { useState } from "react";
import { Alert } from "@ValenceLabs/core/components/Alert/Alert";
import { Button } from "@ValenceLabs/core/components/Button/Button";
import { Dialog } from "@ValenceLabs/core/components/Dialog/Dialog";
import { DialogContent } from "@ValenceLabs/core/components/DialogContent/DialogContent";
import { DialogFooter } from "@ValenceLabs/core/components/DialogFooter/DialogFooter";
import { DialogHeader } from "@ValenceLabs/core/components/DialogHeader/DialogHeader";
import { DialogTitle } from "@ValenceLabs/core/components/DialogTitle/DialogTitle";
import { Field } from "@ValenceLabs/core/components/Field/Field";
import { Icon } from "@ValenceLabs/core/components/Icon/Icon";
import { Input } from "@ValenceLabs/core/components/Input/Input";
import { z } from "zod";
import {
  MailCheck as MailCheckIcon,
  TriangleAlert as TriangleAlertIcon,
} from "@keyline-icons/react/fill";
import { useZodForm } from "@ValenceClient/forms/useZodForm";
import { askForPasswordReset } from "@ValenceClient/session/askForPasswordReset";
import type { ForgotPasswordProps } from "@ValenceScreens/components/ForgotPassword/ForgotPassword.types";
import { t } from "@ValenceI18n/t";

const RESET_PAGE = "/reset-password";

const ForgotPasswordSchema = z.object({
  identifier: z
    .string()
    .trim()
    .min(1, { error: t("screens.profileGate.enterYourUsernameOrEmail") }),
});

/**
 * The way back in for somebody who forgot their password: asks which account by its username or
 * its address, asks the server to email a reset link, and then says to look for it. The answer is
 * the same whether or not the account exists. Where the server can't email the link, it says to ask
 * the server's admin instead.
 *
 * @param initialIdentifier - What to start the field with, such as an address already typed.
 * @param canReset - Whether the server emails reset links.
 */
const ForgotPassword = ({ initialIdentifier = "", canReset = true }: ForgotPasswordProps) => {
  const [isOpen, setIsOpen] = useState(false);
  const [isAsked, setIsAsked] = useState(false);
  const form = useZodForm(
    ForgotPasswordSchema,
    { identifier: initialIdentifier },
    async ({ identifier }) => {
      const isTaken = await askForPasswordReset(
        { identifier },
        new URL(RESET_PAGE, window.location.origin).toString(),
      );

      if (!isTaken) {
        return t("error.common.thatCouldNotBeDone");
      }

      setIsAsked(true);

      return null;
    },
  );

  const close = () => {
    setIsOpen(false);
    setIsAsked(false);
  };

  const { error: identifierProblem, ...identifier } = form.text("identifier");

  if (!canReset) {
    return <p className="text-sm text-muted">{t("common.askYourServerAdminForANewPassword")}</p>;
  }

  return (
    <>
      <Button
        variant="ghost"
        size="sm"
        morph={false}
        onClick={() => {
          form.reset({
            identifier: form.values.identifier === "" ? initialIdentifier : form.values.identifier,
          });
          setIsOpen(true);
        }}
      >
        {t("common.forgotYourPassword")}
      </Button>

      <Dialog
        label={t("screens.forgotPassword.resetYourPassword")}
        open={isOpen}
        onOpenChange={(open) => {
          if (!open) {
            close();
          }
        }}
      >
        {isAsked ? (
          <>
            <DialogHeader close closeLabel={t("common.close")}>
              <DialogTitle>{t("screens.forgotPassword.checkYourEmail")}</DialogTitle>
            </DialogHeader>

            <DialogContent>
              <div className="flex items-start gap-3">
                <Icon of={MailCheckIcon} size={22} tone="muted" className="mt-0.5 shrink-0" />
                <p role="status" className="text-sm leading-relaxed text-muted">
                  {t("screens.forgotPassword.ifAnAccountMatches")}
                </p>
              </div>
            </DialogContent>

            <DialogFooter confirm={{ label: t("common.done"), onChoose: close }} />
          </>
        ) : (
          <form
            noValidate
            aria-label={t("screens.forgotPassword.resetYourPassword")}
            className="contents"
            onSubmit={(event) => {
              event.preventDefault();
              void form.submit();
            }}
          >
            <DialogHeader close closeLabel={t("common.close")}>
              <DialogTitle>{t("screens.forgotPassword.resetYourPassword")}</DialogTitle>
            </DialogHeader>

            <DialogContent>
              <div className="flex flex-col gap-4">
                <p className="text-sm leading-relaxed text-muted">
                  {t("screens.forgotPassword.valenceWillEmailYouALink")}
                </p>

                <Field
                  label={t("screens.forgotPassword.usernameOrEmail")}
                  {...(identifierProblem === undefined ? {} : { error: identifierProblem })}
                >
                  <Input {...identifier} autoFocus autoComplete="username" />
                </Field>

                {form.problem === null ? null : (
                  <Alert tone="error" icon={TriangleAlertIcon} title={form.problem} />
                )}
              </div>
            </DialogContent>

            <DialogFooter
              dismiss={{ label: t("common.cancel"), onChoose: close }}
              confirm={{
                label: t("screens.forgotPassword.sendMeALink"),
                submit: true,
                loading: form.isSubmitting,
              }}
            />
          </form>
        )}
      </Dialog>
    </>
  );
};

ForgotPassword.displayName = "ForgotPassword";

export { ForgotPassword };
