import { useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { askForMoreTime } from '@ValenceClient/screenTime/askForMoreTime';
import { screenTimeQueries } from '@ValenceClient/query/screenTimeQueries';
import { isAPin } from '@ValenceContracts/functions/isAPin';
import { PIN_DIGITS } from '@ValenceContracts/constants/PIN_DIGITS';
import type { MoreTime } from '@ValenceContracts/schemas/ScreenTime';

const MORE_TIME: readonly MoreTime['minutes'][] = [15, 30, 60];

const FIRST_CHOICE = 15;

/**
 * Holds what the account's owner chooses while giving the profile watching more screen time there
 * and then: how much, their PIN as it is typed, and why the server refused where it did, reading
 * the standing again once the time is given so the cover over the app lifts. The PIN can be given
 * as it is sent, for a pad that sends it the moment its last digit is in. Starting again goes
 * back to the first choice, so an amount typed and then given up on is not offered next time.
 *
 * @returns How much is chosen and the choices, the PIN, the refusal, whether it is being sent,
 *   how many tries have been refused, and what to call to choose, type, give and start again.
 */
const useGivingMoreTime = () => {
  const cache = useQueryClient();
  const [minutes, setMinutes] = useState<MoreTime['minutes']>(FIRST_CHOICE);
  const [pin, setPin] = useState('');
  const [problem, setProblem] = useState<string | null>(null);
  const [isSending, setIsSending] = useState(false);
  const [refusals, setRefusals] = useState(0);

  const typePin = (typed: string) => {
    setPin(typed.replace(/\D/gu, '').slice(0, PIN_DIGITS));
    setProblem(null);
  };

  const give = async (typed: string = pin) => {
    if (!isAPin(typed) || isSending) {
      return;
    }

    setIsSending(true);

    const refused = await askForMoreTime(minutes, typed);

    setIsSending(false);

    if (refused !== null) {
      setProblem(refused);
      setPin('');
      setRefusals((made) => made + 1);

      return;
    }

    await cache.invalidateQueries({ queryKey: screenTimeQueries.key });
  };

  const startAgain = () => {
    setMinutes(FIRST_CHOICE);
    setPin('');
    setProblem(null);
  };

  return {
    choices: MORE_TIME,
    minutes,
    choose: setMinutes,
    pin,
    typePin,
    problem,
    isSending,
    refusals,
    give,
    startAgain,
  };
};

export { useGivingMoreTime };
