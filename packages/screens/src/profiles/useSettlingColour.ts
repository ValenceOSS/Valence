import { useEffect, useRef, useState } from 'react';
import type { ProfileColour } from '@ValenceContracts/schemas/ViewerProfile';

const COLOUR_SETTLES_AFTER = 500;

type SettlingColour = {
  moving: ProfileColour | null;
  choose: (colour: ProfileColour) => void;
};

/**
 * A colour being chosen, kept once the picker stops moving rather than at every swatch on the way,
 * so nobody else sees a run of colours on the way to one. One chosen and not yet kept is kept when
 * whatever chose it goes away. Either way it is kept by the newest `keep` given.
 *
 * @param keep - Keeps the colour settled on.
 * @returns The colour being moved through, until it is kept, and what a choice is told to.
 */
const useSettlingColour = (keep: (colour: ProfileColour) => void): SettlingColour => {
  const [moving, setMoving] = useState<ProfileColour | null>(null);
  const settling = useRef<ReturnType<typeof setTimeout> | null>(null);
  const unsent = useRef<ProfileColour | null>(null);

  const send = () => {
    const chosen = unsent.current;

    unsent.current = null;
    settling.current = null;

    if (chosen === null) {
      return;
    }

    keep(chosen);
    setMoving(null);
  };

  const sendLatest = useRef(send);

  useEffect(() => {
    sendLatest.current = send;
  });

  useEffect(
    () => () => {
      if (settling.current !== null) {
        clearTimeout(settling.current);
        sendLatest.current();
      }
    },
    [],
  );

  return {
    moving,
    choose: (colour) => {
      setMoving(colour);
      unsent.current = colour;

      if (settling.current !== null) {
        clearTimeout(settling.current);
      }

      settling.current = setTimeout(() => {
        sendLatest.current();
      }, COLOUR_SETTLES_AFTER);
    },
  };
};

export { useSettlingColour };
