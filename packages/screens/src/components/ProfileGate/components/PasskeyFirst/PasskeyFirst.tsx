import { useEffect, useRef } from 'react';
import { Key as KeyIcon } from '@keyline-icons/react/fill';
import { Button } from '@ValenceLabs/core/components/Button/Button';
import { WayInBackground } from '@ValenceScreens/components/WayInBackground/WayInBackground';
import type { PasskeyFirstProps } from './PasskeyFirst.types';
import { say } from '@ValenceI18n/say';

/**
 * The way in an app's sign-in page opens on: a passkey, asked for the moment the page opens, with a
 * button to ask again and a way to the usual sign-in for somebody without one.
 *
 * The first ask is quiet: a browser that will only ask for a passkey after a tap refuses it, and that
 * is no reason to show somebody an error before they have touched anything.
 *
 * @param name - What this server calls itself.
 * @param isUsingPasskey - Whether a passkey is being asked for.
 * @param problem - What went wrong with the last one, where anything did.
 * @param onPasskey - Told to ask for a passkey, and whether to stay quiet about a refusal.
 * @param onOtherWays - Told somebody wants to sign in another way.
 */
const PasskeyFirst = ({
  name,
  isUsingPasskey,
  problem,
  onPasskey,
  onOtherWays,
}: PasskeyFirstProps) => {
  const hasAsked = useRef(false);

  useEffect(() => {
    if (hasAsked.current) {
      return;
    }

    hasAsked.current = true;
    onPasskey(true);
  }, [onPasskey]);

  return (
    <main className="relative isolate flex min-h-svh flex-col justify-end px-[clamp(1.5rem,6vw,6rem)] pt-16 pb-[clamp(2.5rem,10vh,6rem)]">
      <WayInBackground />

      <div className="flex w-full max-w-xl flex-col items-start gap-6">
        <h1 className="text-[clamp(2.5rem,6.5vw,5rem)] leading-[0.95] font-semibold tracking-[-0.045em] text-text">
          {say('screens.phoneSignIn.signInTheApp')}
        </h1>

        <p className="max-w-md text-base text-muted">
          {say('screens.profileGate.passkeyFirst.useThePasskeyYouSignIn', { name })}
        </p>

        {problem === null ? null : (
          <p role="alert" className="text-sm font-medium text-error-ink">
            {problem}
          </p>
        )}

        <div className="flex flex-wrap items-center gap-2">
          <Button
            variant="primary"
            size="lg"
            shape="pill"
            icon={KeyIcon}
            morph={false}
            loading={isUsingPasskey}
            onClick={() => {
              onPasskey(false);
            }}
          >
            {say('screens.profileGate.passkeyFirst.useAPasskey')}
          </Button>

          <Button variant="ghost" size="lg" shape="pill" morph={false} onClick={onOtherWays}>
            {say('screens.profileGate.passkeyFirst.otherWaysToSignIn')}
          </Button>
        </div>
      </div>
    </main>
  );
};

PasskeyFirst.displayName = 'PasskeyFirst';

export { PasskeyFirst };
