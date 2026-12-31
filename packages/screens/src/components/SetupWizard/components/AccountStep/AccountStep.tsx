import { useId, useState } from 'react';
import { Button } from '@ValenceLabs/core/components/Button/Button';
import { Field } from '@ValenceLabs/core/components/Field/Field';
import { Input } from '@ValenceLabs/core/components/Input/Input';
import { MINIMUM_PASSWORD_LENGTH } from '@ValenceContracts/constants/MINIMUM_PASSWORD_LENGTH';
import { t } from '@ValenceI18n/t';
import { SetupStepFrame } from '@ValenceScreens/components/SetupWizard/components/SetupStepFrame/SetupStepFrame';
import { validateAccount } from '@ValenceScreens/components/SetupWizard/validateAccount';
import { UsernameField } from '@ValenceScreens/components/UsernameField/UsernameField';
import type { AccountStepProps } from '@ValenceScreens/components/SetupWizard/components/AccountStep/AccountStep.types';

/**
 * The administrator's own account: their name, the username they sign in with, an address for
 * password resets if they want them, and a password typed twice. Nothing is made yet; the account is
 * made once the next step says how the server is reached.
 *
 * @param draft - What has been filled in so far.
 * @param onChange - Told as any of it changes.
 * @param onBack - Told to go back to the welcome.
 * @param onContinue - Told to go on, once the account is good.
 */
const AccountStep = ({ draft, onChange, onBack, onContinue }: AccountStepProps) => {
  const formId = useId();
  const [hasTried, setHasTried] = useState(false);
  const errors = validateAccount(draft);
  const shown = hasTried ? errors : {};
  const isGood = Object.keys(errors).length === 0;
  const showsMismatch =
    errors.again !== undefined &&
    (hasTried || (draft.again !== '' && draft.again.length >= draft.password.length));

  const change = (field: keyof typeof draft) => (value: string) => {
    onChange({ ...draft, [field]: value });
  };

  return (
    <SetupStepFrame
      title={t('screens.accountDialog.yourAccount')}
      lead={t('screens.setupWizard.accountStep.thisIsTheAdministrator')}
      onBack={onBack}
      actions={
        <Button type="submit" form={formId} variant="primary" morph={false}>
          {t('common.continue')}
        </Button>
      }
    >
      <form
        id={formId}
        noValidate
        className="flex flex-col gap-5"
        onSubmit={(event) => {
          event.preventDefault();
          setHasTried(true);

          if (isGood) {
            onContinue();
          }
        }}
      >
        <Field
          label={t('common.name')}
          {...(shown.name === undefined ? {} : { error: shown.name })}
        >
          <Input value={draft.name} onValueChange={change('name')} autoComplete="name" autoFocus />
        </Field>

        <UsernameField
          value={draft.username}
          onValueChange={change('username')}
          checksAvailability={false}
          autoComplete="username"
          {...(shown.username === undefined ? {} : { problem: shown.username })}
        />

        <Field
          label={t('screens.addAccountDialog.emailOptional')}
          description={t('screens.setupWizard.accountStep.onlyForAPasswordResetLink')}
          {...(shown.email === undefined ? {} : { error: shown.email })}
        >
          <Input
            type="email"
            value={draft.email}
            onValueChange={change('email')}
            autoComplete="email"
          />
        </Field>

        <div className="grid gap-5 sm:grid-cols-2 sm:items-end">
          <Field
            label={t('common.password')}
            description={t('common.atLeastCountCharacters', { count: MINIMUM_PASSWORD_LENGTH })}
            {...(shown.password === undefined ? {} : { error: shown.password })}
          >
            <Input
              type="password"
              value={draft.password}
              onValueChange={change('password')}
              autoComplete="new-password"
            />
          </Field>

          <Field
            label={t('screens.resetPasswordPage.typeItAgain')}
            {...(showsMismatch && errors.again !== undefined ? { error: errors.again } : {})}
          >
            <Input
              type="password"
              value={draft.again}
              onValueChange={change('again')}
              autoComplete="new-password"
            />
          </Field>
        </div>
      </form>
    </SetupStepFrame>
  );
};

AccountStep.displayName = 'AccountStep';

export { AccountStep };
