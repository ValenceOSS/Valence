import { useState } from 'react';
import type { KeyboardEvent } from 'react';

type KeptText = {
  value: string;
  onValueChange: (value: string) => void;
  onBlur: () => void;
  onKeyDown: (event: KeyboardEvent<HTMLInputElement>) => void;
};

/**
 * A line of text about an account that is kept when somebody leaves its field or presses Enter,
 * rather than with every letter, and put back as it was with Escape. What was kept goes on showing
 * until the account is read again with it, and what the server would not keep stays typed so it can
 * be put right. Anything typed while a value is on its way stays typed.
 *
 * @param saved - What the account holds now.
 * @param keep - Sends a changed value, answering whether it was kept.
 * @param accepts - Whether a value may be sent at all, such as a name not being empty.
 * @returns What its field is given.
 */
const useKeptText = (
  saved: string,
  keep: (value: string) => Promise<boolean>,
  accepts: (value: string) => boolean = () => true,
): KeptText => {
  const [typed, setTyped] = useState<string | null>(null);
  const [kept, setKept] = useState<{ value: string; over: string } | null>(null);

  if (kept !== null && kept.over !== saved) {
    setKept(null);
  }

  const settle = async () => {
    if (typed === null) {
      return;
    }

    const wanted = typed.trim();

    if (wanted === (kept?.value ?? saved)) {
      setTyped(null);

      return;
    }

    if (!accepts(wanted)) {
      return;
    }

    const sent = typed;

    if (await keep(wanted)) {
      setKept({ value: wanted, over: saved });
      setTyped((now) => (now === sent ? null : now));
    }
  };

  return {
    value: typed ?? kept?.value ?? saved,
    onValueChange: setTyped,
    onBlur: () => {
      void settle();
    },
    onKeyDown: (event) => {
      if (event.key === 'Enter') {
        event.currentTarget.blur();
      }

      if (event.key === 'Escape' && typed !== null) {
        event.preventDefault();
        event.stopPropagation();
        setTyped(null);
      }
    },
  };
};

export { useKeptText };
