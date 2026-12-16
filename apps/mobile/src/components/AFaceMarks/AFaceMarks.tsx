import { StyleSheet, View } from 'react-native';
import { Lock, LockOff, Stroller } from '@keyline-icons/react-native/fill';
import { faceMarkOf } from '@ValenceNative/pictures/faceMarkOf';
import { Icon } from '@ValenceMobile/components/Icon/Icon';
import { useTheColours } from '@ValenceMobile/theme/useTheColours';
import { say } from '@ValenceI18n/say';
import type { AFaceMarksProps } from './AFaceMarks.types';

const styles = StyleSheet.create({
  chip: {
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.3,
    shadowRadius: 3,
    elevation: 3,
  },
});

/**
 * The marks over the bottom corners of a face, as the web draws them: a pram at the start where it
 * is a kids’ profile and, where asked, a lock at the end where it has a PIN or a struck-through one
 * where it needs one. Each is a small round chip, raised off the face and sized with it.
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
      ? { of: LockOff, colour: colours.highlight, label: say('screens.profileFace.needsAPin') }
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
      {marks.map((one) => {
        const { mark, glyph } = faceMarkOf(side, one.corner);

        return (
          <View
            key={one.corner}
            pointerEvents="none"
            style={[mark, styles.chip, { backgroundColor: colours.surfaceRaised }]}
          >
            <Icon of={one.of} size={glyph} colour={one.colour} label={one.label} />
          </View>
        );
      })}
    </>
  );
};

AFaceMarks.displayName = 'AFaceMarks';

export { AFaceMarks };
