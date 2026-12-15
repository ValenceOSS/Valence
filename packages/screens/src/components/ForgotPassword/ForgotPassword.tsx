import { useState } from 'react';
import { z } from 'zod';
import {
  MailCheck as MailCheckIcon,
  TriangleAlert as TriangleAlertIcon,
  X as XIcon,
} from '@keyline-icons/react/fill';
import { useZodForm } from '@ValenceClient/forms/useZodForm';
import { askForPasswordReset } from '@ValenceClient/session/askForPasswordReset';
import { Button } from '@ValenceUI/Button';
import { Callout } from '@ValenceUI/Callout';
import { Dialog } from '@ValenceUI/Dialog';
import { DialogContent } from '@ValenceUI/DialogContent';
import { DialogFooter } from '@ValenceUI/DialogFooter';
import { DialogTitle } from '@ValenceUI/DialogTitle';
import { Form } from '@ValenceUI/Form';
import { Icon } from '@ValenceUI/Icon';
import { TextField } from '@ValenceUI/TextField';
import type { ForgotPasswordProps } from './ForgotPassword.types';
import { say } from '@ValenceI18n/say';

const RESET_PAGE = '/reset-password';

const ForgotPasswordSchema = z.object({
  identifier: z
    .string()
    .trim()
    .min(1, { error: say('screens.profileGate.enterYourUsernameOrEmail') }),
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
const ForgotPassword = ({ initialIdentifier = '', canReset = true }: ForgotPasswordProps) => {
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
        return say('error.common.thatCouldNotBeDone');
      }

      setIsAsked(true);

      return null;
    },
  );

  const close = () => {
    setIsOpen(false);
    setIsAsked(false);
  };

  const closeButton = (
    <Button isIconOnly variant="ghost" label={say('common.close')} size="sm" onClick={close}>
      <Icon of={XIcon} size={16} />
    </Button>
  );

  if (!canReset) {
    return (
      <p className="text-center text-sm text-text-muted">
        {say('common.askYourServerAdminForANewPassword')}
      </p>
    );
  }

  return (
    <>
      <Button
        variant="ghost"
        size="sm"
        onClick={() => {
          form.reset({
            identifier: form.values.identifier === '' ? initialIdentifier : form.values.identifier,
          });
          setIsOpen(true);
        }}
      >
        {say('common.forgotYourPassword')}
      </Button>

      <Dialog
        label={say('screens.forgotPassword.resetYourPassword')}
        isOpen={isOpen}
        onClose={close}
      >
        {isAsked ? (
          <>
            <DialogTitle
              title={say('screens.forgotPassword.checkYourEmail')}
              icon={<Icon of={MailCheckIcon} size={24} tone="muted" />}
            >
              {closeButton}
            </DialogTitle>

            <DialogContent>
              <p role="status" className="text-sm leading-relaxed text-text-muted">
                {say('screens.forgotPassword.ifAnAccountMatches')}
              </p>
            </DialogContent>

            <DialogFooter confirm={{ label: say('common.done'), onChoose: close }} />
          </>
        ) : (
          <>
            <DialogTitle title={say('screens.forgotPassword.resetYourPassword')}>
              {closeButton}
            </DialogTitle>

            <Form
              label={say('screens.forgotPassword.resetYourPassword')}
              onSubmit={form.submit}
              isDialog
            >
              <DialogContent>
                <div className="flex flex-col gap-4">
                  <p className="text-sm leading-relaxed text-text-muted">
                    {say('screens.forgotPassword.valenceWillEmailYouALink')}
                  </p>

                  <TextField
                    label={say('screens.forgotPassword.usernameOrEmail')}
                    {...form.text('identifier')}
                    hasFocusOnMount
                    autoComplete="username"
                  />

                  {form.problem === null ? null : (
                    <Callout tone="danger" icon={TriangleAlertIcon} title={form.problem} />
                  )}
                </div>
              </DialogContent>

              <DialogFooter
                dismiss={{ onChoose: close }}
                confirm={{
                  label: say('screens.forgotPassword.sendMeALink'),
                  isSubmit: true,
                  isLoading: form.isSubmitting,
                }}
              />
            </Form>
          </>
        )}
      </Dialog>
    </>
  );
};

ForgotPassword.displayName = 'ForgotPassword';

export { ForgotPassword };
