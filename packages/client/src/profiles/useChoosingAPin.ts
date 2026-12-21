import { useCallback, useState } from 'react';

type ChoosingAPin = {
  typed: string;
  isAgain: boolean;
  isMismatched: boolean;
  misses: number;
  type: (digits: string) => void;
  full: (pin: string) => string | null;
  reset: () => void;
  startAfresh: () => void;
};

/**
 * Chooses a new PIN by typing it twice, as a phone asks for a new passcode: once it is typed in
 * full it is asked for again, and the PIN is chosen once both match, its digits left showing while
 * it is kept. Where they do not, both are forgotten and the first is asked for again, saying they
 * did not match until the next digit.
 *
 * @returns The digits being typed now, whether they are the second time, whether the last two did
 *   not match and how many times they have not, and what to do as digits are typed, once a PIN is
 *   typed in full, to start again, and to start afresh with no misses counted.
 */
const useChoosingAPin = (): ChoosingAPin => {
  const [first, setFirst] = useState<string | null>(null);
  const [typed, setTyped] = useState('');
  const [misses, setMisses] = useState(0);
  const [isMismatched, setIsMismatched] = useState(false);

  const reset = useCallback(() => {
    setFirst(null);
    setTyped('');
    setIsMismatched(false);
  }, []);

  const startAfresh = useCallback(() => {
    reset();
    setMisses(0);
  }, [reset]);

  return {
    typed,
    isAgain: first !== null,
    isMismatched,
    misses,
    type: (digits) => {
      setTyped(digits);

      if (digits !== '') {
        setIsMismatched(false);
      }
    },
    full: (pin) => {
      if (pin === first) {
        return pin;
      }

      setTyped('');

      if (first === null) {
        setFirst(pin);

        return null;
      }

      setFirst(null);
      setMisses((was) => was + 1);
      setIsMismatched(true);

      return null;
    },
    reset,
    startAfresh,
  };
};

export type { ChoosingAPin };

export { useChoosingAPin };
