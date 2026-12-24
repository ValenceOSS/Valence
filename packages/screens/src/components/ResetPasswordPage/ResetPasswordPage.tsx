import { useState } from 'react';
import { useSearch } from '@tanstack/react-router';
import { Button } from '@ValenceLabs/core/components/Button/Button';
import { Field } from '@ValenceLabs/core/components/Field/Field';
import { Input } from '@ValenceLabs/core/components/Input/Input';
import { Link } from '@ValenceLabs/core/components/Link/Link';
import { WayInBackground } from '@ValenceScreens/components/WayInBackground/WayInBackground';
import { WayInMark } from '@ValenceScreens/components/WayInMark/WayInMark';
import { resetPassword } from '@ValenceClient/session/resetPassword';
import { MINIMUM_PASSWORD_LENGTH } from '@ValenceContracts/constants/MINIMUM_PASSWORD_LENGTH';
import { ForgotPassword } from '@ValenceScreens/components/ForgotPassword/ForgotPassword';
import type { ResetPasswordPageProps } from './ResetPasswordPage.types';
import { say } from '@ValenceI18n/say';
import { sayCount } from '@ValenceI18n/sayCount';

/**
 * Where a password reset link lands: takes a new password, twice, and sets it with the link's token.
 * A link that has expired or was used already says so and offers to send another.
 *
 * @param name - What this instance is called.
 */
const ResetPasswordPage = ({ name }: ResetPasswordPageProps) => {
  const search = useSearch({ strict: false });
  const token =
    search.error === undefined && search.token !== undefined && search.token !== ''
      ? search.token
      : null;
  const [password, setPassword] = useState('');
  const [again, setAgain] = useState('');
  const [isSaving, setIsSaving] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);
  const [isChanged, setIsChanged] = useState(false);

  const isLongEnough = password.length >= MINIMUM_PASSWORD_LENGTH;
  const isMatched = password === again;

  const submit = async () => {
    if (token === null) {
      return;
    }

    setIsSaving(true);
    setProblem(null);

    const outcome = await resetPassword(token, password);

    setIsSaving(false);

    if (outcome.kind === 'changed') {
      setIsChanged(true);

      return;
    }

    setProblem(outcome.reason);
  };

  const mismatch =
    again !== '' && !isMatched ? say('screens.resetPasswordPage.theTwoPasswordsAreNotThe') : null;

  return (
    <main className="relative isolate flex min-h-svh flex-col px-[clamp(1.5rem,6vw,6rem)] pt-6 pb-[clamp(2.5rem,10vh,6rem)]">
      <WayInBackground />

      <header className="flex min-h-11 items-center">
        <WayInMark name={name} isSmall />
      </header>

      <div className="mt-auto flex w-full max-w-md flex-col items-start gap-6 pt-16">
        <h1 className="text-[clamp(2.5rem,6.5vw,5rem)] leading-[0.95] font-semibold tracking-[-0.045em] text-text">
          {say('screens.forgotPassword.resetYourPassword')}
        </h1>

        {isChanged ? (
          <>
            <p role="status" className="text-base text-muted">
              {say('screens.resetPasswordPage.yourPasswordIsChanged')}
            </p>

            <Link href="/">{say('screens.profileGate.signIn')}</Link>
          </>
        ) : token === null ? (
          <>
            <p role="alert" className="text-base text-muted">
              {say('client.session.resetPassword.thatLinkHasExpired')}
            </p>

            <ForgotPassword />
          </>
        ) : (
          <form
            noValidate
            className="flex w-full flex-col items-start gap-4"
            onSubmit={(event) => {
              event.preventDefault();
              void submit();
            }}
          >
            <Field
              label={say('screens.adminArea.accountsPanel.newPassword')}
              description={sayCount('common.atLeastCountCharacters', MINIMUM_PASSWORD_LENGTH)}
              className="w-full"
            >
              <Input
                type="password"
                size="lg"
                shape="pill"
                autoComplete="new-password"
                autoFocus
                value={password}
                onValueChange={setPassword}
              />
            </Field>

            <Field
              label={say('screens.resetPasswordPage.typeItAgain')}
              className="w-full"
              {...(mismatch === null
                ? problem === null
                  ? {}
                  : { error: problem }
                : { error: mismatch })}
            >
              <Input
                type="password"
                size="lg"
                shape="pill"
                autoComplete="new-password"
                value={again}
                onValueChange={setAgain}
              />
            </Field>

            <Button
              type="submit"
              variant="primary"
              size="lg"
              shape="pill"
              morph={false}
              loading={isSaving}
              disabled={!isLongEnough || !isMatched}
            >
              {say('screens.resetPasswordPage.setThePassword')}
            </Button>

            {problem === null ? null : <ForgotPassword />}
          </form>
        )}
      </div>
    </main>
  );
};

ResetPasswordPage.displayName = 'ResetPasswordPage';

export { ResetPasswordPage };
