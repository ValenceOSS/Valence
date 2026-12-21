import { Lock, LockOff, Stroller } from '@keyline-icons/react-native/fill';
import { useTheColours } from '@ValenceMobile/theme/useTheColours';
import { say } from '@ValenceI18n/say';
import { AFaceMark } from './components/AFaceMark/AFaceMark';
import type { AFaceMarksProps } from './AFaceMarks.types';

/**
 * The marks over the bottom corners of a face, on the edge of its picture where the ring turns the
 * corner: a pram at the start where it is a kids’ profile and, where asked, a lock at the end where
 * it has a PIN or a struck-through one where it needs one.
 *
 * @param profile - Whose face it is.
 * @param side - How wide the face is.
 * @param showsPin - Whether to mark its PIN, for a screen where one is chosen.
 * @returns The marks, or nothing where it has none.
 */
const AFaceMarks = ({ profile, side, showsPin = false }: AFaceMarksProps) => {
  const colours = useTheColours();
  const pin = !showsPin
    ? null
    : profile.needsAPin === true
      ? {
          of: LockOff,
          colour: colours.highlight,
          label: say('screens.profileFace.pinSetupRequired'),
        }
      : profile.hasPin === true
        ? { of: Lock, colour: colours.textMuted, label: say('screens.whoIsWatching.hasAPin') }
        : null;
  const marks = [
    ...(profile.isKids === true
      ? [
          {
            corner: 'start' as const,
            of: Stroller,
            colour: colours.textMuted,
            label: say('screens.profileFace.kidsProfile'),
          },
        ]
      : []),
    ...(pin === null ? [] : [{ corner: 'end' as const, ...pin }]),
  ];

  if (marks.length === 0) {
    return null;
  }

  return (
    <>
      {marks.map((one) => (
        <AFaceMark
          key={one.corner}
          side={side}
          corner={one.corner}
          of={one.of}
          colour={one.colour}
          label={one.label}
        />
      ))}
    </>
  );
};

AFaceMarks.displayName = 'AFaceMarks';

export { AFaceMarks };
