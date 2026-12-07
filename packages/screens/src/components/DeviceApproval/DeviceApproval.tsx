import { useEffect, useState } from 'react';
import { Button } from '@ValenceUI/Button';
import { Spinner } from '@ValenceUI/Spinner';
import { TextField } from '@ValenceUI/TextField';
import { answerDeviceRequest, readDeviceRequest } from '@ValenceClient/session/auth';
import type { DeviceRequest } from '@ValenceClient/session/auth';
import { isKodiAsking } from '@ValenceClient/session/isKodiAsking';
import { DeviceLabel } from '@ValenceScreens/components/DeviceLabel/DeviceLabel';
import { sayAgain } from '@ValenceI18n/sayAgain';
import { tidyTheCode } from '@ValenceCore/functions/tidyTheCode';
import type { DeviceApprovalProps } from './DeviceApproval.types';
import { say } from '@ValenceI18n/say';

type Standing = 'asking' | 'reading' | 'unknown' | 'allowed' | 'refused' | 'wrong';

/**
 * The other half of signing a television in: the phone says yes.
 *
 * Reached by opening the address the television shows, or scanning its code, and then typing the code
 * the television shows. The code is always typed, never carried in the address: typing what is on the
 * screen is what shows that the person saying yes is in front of that television, rather than holding
 * a link or a photograph of one.
 *
 * The code is checked against the server before anything is offered, so what somebody approves is a
 * request that exists rather than a string they typed. Turning it down is offered as plainly as
 * letting it in, because somebody who was not expecting to be asked is the case this exists for.
 *
 * @param name - What this instance is called.
 */
const DeviceApproval = ({ name }: DeviceApprovalProps) => {
  const [typed, setTyped] = useState('');
  const [standing, setStanding] = useState<Standing>('asking');
  const [isAnswering, setIsAnswering] = useState(false);
  const [asking, setAsking] = useState<DeviceRequest['asking']>(null);

  useEffect(() => {
    if (standing !== 'reading') {
      return;
    }

    let isStillHere = true;

    void readDeviceRequest(tidyTheCode(typed)).then((found) => {
      if (!isStillHere) {
        return;
      }

      setAsking(found?.asking ?? null);
      setStanding(found === null ? 'wrong' : found.status === 'pending' ? 'unknown' : 'wrong');
    });

    return () => {
      isStillHere = false;
    };
  }, [standing, typed]);

  const isKodi = isKodiAsking(asking);

  const answer = async (isAllowed: boolean): Promise<void> => {
    setIsAnswering(true);

    const recorded = await answerDeviceRequest(tidyTheCode(typed), isAllowed);

    setIsAnswering(false);
    setStanding(!recorded ? 'wrong' : isAllowed ? 'allowed' : 'refused');
  };

  return (
    <main className="mx-auto flex min-h-svh w-full max-w-md flex-col justify-center gap-6 px-6 py-16">
      <header className="flex flex-col gap-2">
        <h1 className="text-2xl font-medium text-text">
          {isKodi ? say('common.signInToKodi') : say('common.signInATelevision')}
        </h1>

        <p className="text-sm text-text-muted">
          {say('screens.deviceApproval.aTelevisionShowedYouACode', { name })}
        </p>
      </header>

      {standing === 'allowed' ? (
        <p className="text-base text-text">
          {isKodi
            ? say('screens.deviceApproval.doneKodiWillBeSignedIn')
            : say('screens.deviceApproval.doneTheTelevisionShouldBeWatching')}
        </p>
      ) : standing === 'refused' ? (
        <p className="text-base text-text">
          {isKodi
            ? say('screens.deviceApproval.deniedKodiWasNotSignedIn')
            : say('screens.deviceApproval.turnedDownNothingWasSignedIn')}
        </p>
      ) : standing === 'reading' ? (
        <Spinner label={say('screens.deviceApproval.checkingThatCode')} />
      ) : standing === 'unknown' ? (
        <div className="flex flex-col gap-4">
          <p className="text-base text-text">
            {isKodi ? say('common.kodiIsAskingToSignIn') : say('common.aTelevisionIsAskingToSign')}
          </p>

          {asking === null ? null : (
            <span className="flex flex-col gap-1 text-sm">
              <DeviceLabel
                device={sayAgain(asking.device)}
                client={sayAgain(asking.client)}
                identity={asking.identity}
                clientKind="tv"
              />
              {asking.address === null ? null : (
                <span className="text-xs text-text-muted">
                  {say('common.askedFromAddress', { address: asking.address })}
                </span>
              )}
            </span>
          )}

          <Button
            variant="glossy"
            size="lg"
            isLoading={isAnswering}
            onClick={() => {
              void answer(true);
            }}
          >
            {say('common.yesThatIsMine')}
          </Button>

          <Button
            variant="ghost"
            size="lg"
            onClick={() => {
              void answer(false);
            }}
          >
            {say('common.noIDidNotAskFor')}
          </Button>
        </div>
      ) : (
        <form
          className="flex flex-col gap-4"
          onSubmit={(event) => {
            event.preventDefault();
            setStanding('reading');
          }}
        >
          <TextField
            label={say('common.theCodeOnTheTelevision')}
            value={typed}
            onValueChange={setTyped}
            autoComplete="one-time-code"
            hasFocusOnMount
            {...(standing === 'wrong' ? { error: say('common.thatCodeHasRunOutOr') } : {})}
          />

          <Button type="submit" variant="glossy" size="lg" disabled={tidyTheCode(typed) === ''}>
            {say('common.continue')}
          </Button>
        </form>
      )}
    </main>
  );
};

DeviceApproval.displayName = 'DeviceApproval';

export { DeviceApproval };
