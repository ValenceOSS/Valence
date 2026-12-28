import { useState } from 'react';
import { useNavigate, useParams } from '@tanstack/react-router';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Key as KeyIcon } from '@keyline-icons/react/fill';
import { Button } from '@ValenceLabs/core/components/Button/Button';
import { Field } from '@ValenceLabs/core/components/Field/Field';
import { Input } from '@ValenceLabs/core/components/Input/Input';
import { Link } from '@ValenceLabs/core/components/Link/Link';
import { Spinner } from '@ValenceLabs/core/components/Spinner/Spinner';
import { sessionQueries } from '@ValenceClient/query/sessionQueries';
import { WayInMark } from '@ValenceScreens/components/WayInMark/WayInMark';
import { WayInBackground } from '@ValenceScreens/components/WayInBackground/WayInBackground';
import { readSetupLink } from '@ValenceClient/setup/readSetupLink';
import { redeemSetupLink } from '@ValenceClient/setup/redeemSetupLink';
import { giveFirstPassword } from '@ValenceClient/setup/giveFirstPassword';
import { registerPasskey } from '@ValenceClient/session/auth';
import { MINIMUM_PASSWORD_LENGTH } from '@ValenceContracts/constants/MINIMUM_PASSWORD_LENGTH';
import { UsernameSchema } from '@ValenceContracts/schemas/SetupLink';
import { isPasskeySupported } from '@ValenceScreens/passkeys/isPasskeySupported';
import { say } from '@ValenceI18n/say';
import { sayCount } from '@ValenceI18n/sayCount';
import type { WelcomePageProps } from './WelcomePage.types';
import { EMAIL_PATTERN } from '@ValenceContracts/constants/EMAIL_PATTERN';

type Finish = 'choosing' | 'passkeyFailed' | 'needsSignIn';

/**
 * Where a setup link lands, for somebody signed out: welcomes them by name and asks for what their
 * administrator left for them to choose — their username the first time, an email address if the
 * account has none, and a password or a passkey — then signs them in and takes them into Valence. A
 * link already used, revoked or run out says so and to ask for another.
 *
 * Used on an account already in use, the same page is a friendlier password reset: the username is
 * kept, and a new password or passkey is chosen.
 *
 * @param name - What this instance is called.
 */
const WelcomePage = ({ name }: WelcomePageProps) => {
  const { token = '' } = useParams({ strict: false });
  const cache = useQueryClient();
  const navigate = useNavigate();
  const asked = useQuery({
    queryKey: ['setup-link', token],
    queryFn: () => readSetupLink(token),
    retry: false,
    staleTime: Infinity,
  });
  const wayIn = useQuery(sessionQueries.wayIn());
  const [username, setUsername] = useState<string | null>(null);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [isUsingPasskey, setIsUsingPasskey] = useState(false);
  const [isFinishing, setIsFinishing] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);
  const [finish, setFinish] = useState<Finish>('choosing');

  const details = asked.data ?? null;
  const mayRename = details !== null && !details.hasPassword;
  const chosenUsername = (username ?? details?.suggestedUsername ?? '').trim();
  const chosenEmail = email.trim();
  const canPasskey = isPasskeySupported();

  /**
   * Takes them into Valence, signed in.
   */
  const goIn = async () => {
    await cache.invalidateQueries({ queryKey: ['session'] });
    await navigate({ to: '/' });
  };

  /**
   * Makes a passkey for the account just set up, and goes in once it is made.
   */
  const makePasskey = async () => {
    setIsFinishing(true);
    setProblem(null);

    const made = await registerPasskey(say('common.thisDevice'));

    setIsFinishing(false);

    if (made.kind === 'registered') {
      await goIn();

      return;
    }

    setFinish('passkeyFailed');
    setProblem(made.kind === 'failed' ? made.reason : null);
  };

  const submit = async () => {
    if (details === null || isFinishing) {
      return;
    }

    setIsFinishing(true);
    setProblem(null);

    const redeemed = await redeemSetupLink(token, {
      ...(mayRename && chosenUsername !== '' ? { username: chosenUsername } : {}),
      ...(!details.hasEmail && chosenEmail !== '' ? { email: chosenEmail } : {}),
      ...(isUsingPasskey ? {} : { password }),
    });

    setIsFinishing(false);

    if (redeemed.kind === 'refused') {
      setProblem(redeemed.refusal?.message ?? null);

      return;
    }

    if (!redeemed.value.isSignedIn) {
      setFinish('needsSignIn');

      return;
    }

    if (isUsingPasskey) {
      await makePasskey();

      return;
    }

    await goIn();
  };

  const setPasswordInstead = async () => {
    setIsFinishing(true);
    setProblem(null);

    const refusal = await giveFirstPassword(password);

    setIsFinishing(false);

    if (refusal !== null) {
      setProblem(refusal.message);

      return;
    }

    await goIn();
  };

  const isReady =
    details !== null &&
    (!mayRename || UsernameSchema.safeParse(chosenUsername).success) &&
    (chosenEmail === '' || EMAIL_PATTERN.test(chosenEmail)) &&
    (isUsingPasskey || password.length >= MINIMUM_PASSWORD_LENGTH);

  const title =
    'text-[clamp(2.5rem,6.5vw,5rem)] leading-[0.95] font-semibold tracking-[-0.045em] text-text';

  const passwordField = (error: string | null, isFirst: boolean) => (
    <Field
      label={say('common.password')}
      description={sayCount('common.atLeastCountCharacters', MINIMUM_PASSWORD_LENGTH)}
      className="w-full"
      {...(error === null ? {} : { error })}
    >
      <Input
        type="password"
        size="lg"
        shape="pill"
        autoComplete="new-password"
        autoFocus={isFirst}
        value={password}
        onValueChange={setPassword}
      />
    </Field>
  );

  return (
    <main className="relative isolate flex min-h-svh flex-col px-[clamp(1.5rem,6vw,6rem)] pt-6 pb-[clamp(2.5rem,10vh,6rem)]">
      <WayInBackground splashscreen={wayIn.data?.splashscreen ?? null} />

      <header className="flex min-h-11 items-center">
        <WayInMark name={name} isSmall />
      </header>

      <div className="mt-auto flex w-full max-w-md flex-col items-start gap-6 pt-16">
        {asked.isPending ? (
          <Spinner label={say('screens.welcomePage.readingYourLink')} size="lg" />
        ) : details === null ? (
          <>
            <h1 className={title}>{say('server.email.composeLinkEmail.setUpYourAccount')}</h1>

            <p role="alert" className="text-base text-muted">
              {say('error.setupLink.thatLinkNoLongerWorks')}
            </p>

            <Link href="/">{say('screens.profileGate.signIn')}</Link>
          </>
        ) : finish === 'needsSignIn' ? (
          <>
            <h1 className={title}>
              {say('server.email.composeLinkEmail.welcomeName', { name: details.name })}
            </h1>

            <p role="status" className="text-base text-muted">
              {say('screens.welcomePage.yourPasswordIsSetSignInWithIt')}
            </p>

            <Link href="/">{say('screens.profileGate.signIn')}</Link>
          </>
        ) : finish === 'passkeyFailed' ? (
          <>
            <h1 className={title}>{say('screens.welcomePage.yourPasskeyWasNotMade')}</h1>

            <p className="text-base text-muted">
              {say('screens.welcomePage.yourAccountIsSetUpTryThePasskeyAgain')}
            </p>

            <Button
              variant="primary"
              size="lg"
              shape="pill"
              icon={KeyIcon}
              morph={false}
              loading={isFinishing}
              onClick={() => {
                void makePasskey();
              }}
            >
              {say('screens.welcomePage.tryThePasskeyAgain')}
            </Button>

            {passwordField(problem, false)}

            <Button
              variant="glass"
              size="lg"
              shape="pill"
              morph={false}
              disabled={password.length < MINIMUM_PASSWORD_LENGTH || isFinishing}
              onClick={() => {
                void setPasswordInstead();
              }}
            >
              {say('screens.welcomePage.useThisPasswordInstead')}
            </Button>
          </>
        ) : (
          <form
            noValidate
            className="flex w-full flex-col items-start gap-5"
            onSubmit={(event) => {
              event.preventDefault();
              void submit();
            }}
          >
            <h1 className={title}>
              {say('server.email.composeLinkEmail.welcomeName', { name: details.name })}
            </h1>

            <p className="text-base text-muted">
              {details.hasPassword
                ? say('screens.welcomePage.chooseANewPasswordOrAPasskey')
                : say('screens.welcomePage.chooseHowYouSignIn', { server: name })}
            </p>

            {mayRename ? (
              <Field
                label={say('common.username')}
                description={say('screens.welcomePage.youSignInWithThisOrYourEmail')}
                className="w-full"
              >
                <Input
                  size="lg"
                  shape="pill"
                  autoComplete="username"
                  autoFocus
                  value={username ?? details.suggestedUsername}
                  onValueChange={setUsername}
                />
              </Field>
            ) : (
              <p className="text-base text-text">
                {say('screens.welcomePage.yourUsernameIsUsername', {
                  username: details.username ?? '',
                })}
              </p>
            )}

            {details.hasEmail ? null : (
              <Field
                label={say('screens.addAccountDialog.emailOptional')}
                className="w-full"
                {...(details.canResetPassword
                  ? { description: say('screens.welcomePage.anAddressLetsYouResetYourPassword') }
                  : {})}
              >
                <Input
                  type="email"
                  size="lg"
                  shape="pill"
                  autoComplete="email"
                  value={email}
                  onValueChange={setEmail}
                />
              </Field>
            )}

            {isUsingPasskey ? (
              <p className="text-base text-muted">
                {say('screens.welcomePage.yourDeviceWillAskToMakeAPasskey')}
              </p>
            ) : (
              passwordField(null, !mayRename)
            )}

            {problem === null ? null : (
              <p role="alert" className="text-sm font-medium text-error-ink">
                {problem}
              </p>
            )}

            <div className="flex flex-wrap items-center gap-2">
              <Button
                type="submit"
                variant="primary"
                size="lg"
                shape="pill"
                morph={false}
                loading={isFinishing}
                disabled={!isReady}
              >
                {say('common.continue')}
              </Button>

              {!canPasskey ? null : (
                <Button
                  type="button"
                  variant="ghost"
                  size="lg"
                  shape="pill"
                  icon={KeyIcon}
                  morph={false}
                  onClick={() => {
                    setIsUsingPasskey((current) => !current);
                  }}
                >
                  {isUsingPasskey
                    ? say('screens.welcomePage.useAPasswordInstead')
                    : say('screens.welcomePage.createAPasskeyInstead')}
                </Button>
              )}
            </div>
          </form>
        )}
      </div>
    </main>
  );
};

WelcomePage.displayName = 'WelcomePage';

export { WelcomePage };
