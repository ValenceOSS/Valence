import { useContext, useState } from "react";
import { Animated, Pressable, StyleSheet, Text, View } from "react-native";
import type { AccessibilityActionEvent } from "react-native";
import { Icon } from "@ValenceMobile/components/Icon/Icon";
import { useTheColours } from "@ValenceMobile/theme/useTheColours";
import { withAlpha } from "@ValenceCore/functions/withAlpha";
import { FONTS } from "@ValenceNative/theme/FONTS";
import { EASINGS } from "@ValenceMobile/theme/EASINGS";
import { TAKES_FOCUS } from "@ValenceMobile/components/Button/TAKES_FOCUS";
import { spareBesideOf } from "@ValenceMobile/components/Button/spareBesideOf";
import type { ButtonProps } from "@ValenceMobile/components/Button/Button.types";
import { useHowLargeToDraw } from "@ValenceMobile/hooks/useHowLargeToDraw";
import { ASpinner } from "@ValenceMobile/components/ASpinner/ASpinner";

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

const PRESSED_SCALE = 0.97;

const DIMMED = 0.7;

const PRESSES_IN = 100;

const LETS_GO_OVER = 150;

const ICON_SIZE = 18;

const styles = StyleSheet.create({
  bare: {},
  bright: { alignItems: "center", borderRadius: 12, paddingHorizontal: 18, paddingVertical: 12 },
  brightWord: { includeFontPadding: false, fontSize: 16, fontFamily: FONTS.sans.semibold },
  fills: { bottom: 0, left: 0, position: "absolute", right: 0, top: 0 },
  ghost: {
    alignItems: "center",
    alignSelf: "center",
    borderRadius: 999,
    paddingHorizontal: 18,
    paddingVertical: 11,
  },
  ghostWide: { borderRadius: 12, paddingVertical: 12 },
  ghostWord: { includeFontPadding: false, fontSize: 15, fontFamily: FONTS.sans.semibold },
  hidden: { opacity: 0 },
  pressed: { opacity: 0.75 },
  pressedBare: { opacity: 0.9 },
  quiet: { alignItems: "center", paddingVertical: 12 },
  quietWord: { includeFontPadding: false, fontSize: 15, fontFamily: FONTS.sans.semibold },
  said: { alignItems: "center", flexDirection: "row", gap: 8 },
  spinning: {
    alignItems: "center",
    bottom: 0,
    justifyContent: "center",
    left: 0,
    position: "absolute",
    right: 0,
    top: 0,
  },
  wide: { alignSelf: "stretch" },
});

/**
 * The only thing on a phone that owns a press.
 *
 * `Pressable` lives here and nowhere else, which is the same rule the browser client keeps about
 * `<button>` — a control that draws itself is a control that drifts, and a household looking at two
 * clients should not be able to tell which one somebody built first.
 *
 * A bare one draws nothing and says nothing about what it holds, which is how a poster or a pill
 * becomes pressable without a second component learning how to take a press.
 *
 * It gives way under the finger the moment it is touched, shrinking a touch on a spring and
 * springing back when let go, as a control on the phone does; one that fills what holds it stays
 * put, since the picture it stands over should not move.
 *
 * A keyboard or a screen reader can move to it unless `TAKES_FOCUS` says otherwise, as it does for
 * what waits off screen in a row that Android would scroll to reach it.
 *
 * @param children - What it says.
 * @param onPress - What it does, told where it was pressed for a press area that cares.
 * @param onLongPress - What holding it down does, where holding it offers more than a press.
 * @param heldLabel - What holding it down does, offered among the actions a screen reader reads
 *   out.
 * @param tone - Whether it is the thing to press on a page, drawn in the page's own ink so it is
 *   white on a dark page and dark on a light one, as every client draws it; the thing to press over
 *   artwork, which is white whatever the page is; a soft pill for a thing somebody may want rather
 *   than the thing to press; a thing that can be; or only the press itself.
 * @param icon - What is drawn after what it says, where anything is, as the web draws it; a thin
 *   one, such as a chevron, is drawn as close as a full one would be, so the words sit in the
 *   middle.
 * @param fills - Whether it takes up the whole of whatever holds it, for a press area with no shape
 *   of its own — the picture a film is playing on, which is pressed to put the controls away.
 * @param isWide - Whether it takes the full width it is given, where it would otherwise keep to the
 *   width of what it says; a soft pill that does takes the shape of the thing to press, which it
 *   sits beside or beneath.
 * @param holdsStill - Whether it stays exactly as it is under the finger, neither shrinking nor
 *   dimming, for a press area that is the thing being read, as a page of a book is.
 * @param dims - Whether it only dims under the finger rather than shrinking, for a face, which a
 *   press should not make smaller.
 * @param isBusy - Whether what it started is still going, a spinner over its words, which keep
 *   their room so the button stays the size it was.
 * @param isDisabled - Whether it can be pressed at all.
 * @param isChosen - Whether this is the one currently picked, where it is one of several.
 * @param isDestructive - Whether it takes something away, which draws it in the danger colour.
 * @param label - What it is called, where what it says is not enough.
 * @param dismissal - What puts away the thing it opens, for somebody using VoiceOver or TalkBack,
 *   where others put it away by swiping it off: offered among the actions the screen reader reads
 *   out.
 * @param isOnlyDrawn - Whether it is drawn without taking a press of its own, for a menu that holds
 *   it and takes the press itself.
 */
const Button = ({
  children,
  onPress,
  onLongPress,
  heldLabel,
  tone = "bold",
  icon,
  fills = false,
  holdsStill = false,
  dims = false,
  isWide = false,
  isBusy = false,
  isDisabled = false,
  isChosen,
  isDestructive = false,
  label,
  dismissal,
  isOnlyDrawn = false,
}: ButtonProps) => {
  const colours = useTheColours();
  const larger = useHowLargeToDraw();
  const takesFocus = useContext(TAKES_FOCUS);
  const [scale] = useState(() => new Animated.Value(1));
  const [lit] = useState(() => new Animated.Value(1));
  const [isPressed, setIsPressed] = useState(false);
  const isBold = tone === "bold";
  const isBright = tone === "bright" || isBold;
  const isGhost = tone === "ghost";
  const isBare = tone === "bare";
  const filled = isBold ? colours.text : "#ffffff";
  const said = isDestructive
    ? colours.danger
    : isGhost
      ? colours.text
      : isBold
        ? colours.surface
        : isBright
          ? "#000000"
          : colours.accent;
  const look = (isHeld: boolean) => [
    isBare ? styles.bare : isGhost ? styles.ghost : isBright ? styles.bright : styles.quiet,
    fills && styles.fills,
    isWide && styles.wide,
    isWide && isGhost && styles.ghostWide,
    isBright && { backgroundColor: filled },
    isGhost && {
      backgroundColor: withAlpha(isDestructive ? colours.danger : colours.text, 0.1),
    },
    isHeld && !holdsStill && !dims && (isBare ? styles.pressedBare : styles.pressed),
    isDisabled && styles.pressed,
  ];
  const spinner = <ASpinner colour={isBright || isGhost ? said : colours.accent} />;
  const inside = isBare ? (
    isBusy ? (
      spinner
    ) : (
      children
    )
  ) : (
    <View style={[styles.said, isBusy && styles.hidden]}>
      <Text
        style={[
          isBright ? styles.brightWord : isGhost ? styles.ghostWord : styles.quietWord,
          { color: said },
        ]}
      >
        {children}
      </Text>

      {icon === undefined ? null : (
        <View style={{ marginHorizontal: -spareBesideOf(icon, ICON_SIZE * larger) }}>
          <Icon of={icon} size={ICON_SIZE} colour={said} />
        </View>
      )}
    </View>
  );
  const shown =
    isBusy && !isBare ? (
      <>
        {inside}
        <View pointerEvents="none" style={styles.spinning}>
          {spinner}
        </View>
      </>
    ) : (
      inside
    );

  if (isOnlyDrawn) {
    return <View style={look(false)}>{shown}</View>;
  }

  const giveWay = (to: number) => {
    setIsPressed(to !== 1);

    if (dims) {
      Animated.timing(lit, {
        toValue: to === 1 ? 1 : DIMMED,
        duration: to === 1 ? LETS_GO_OVER : PRESSES_IN,
        easing: EASINGS.out,
        useNativeDriver: true,
      }).start();
    } else if (!fills && !holdsStill) {
      Animated.timing(scale, {
        toValue: to,
        duration: to === 1 ? LETS_GO_OVER : PRESSES_IN,
        easing: EASINGS.out,
        useNativeDriver: true,
      }).start();
    }
  };

  const actions = [
    ...(dismissal === undefined ? [] : [{ name: "dismiss", label: dismissal.label }]),
    ...(onLongPress === undefined || heldLabel === undefined
      ? []
      : [{ name: "longpress", label: heldLabel }]),
  ];

  return (
    <AnimatedPressable
      accessibilityRole="button"
      accessibilityState={{
        disabled: isDisabled || isBusy,
        busy: isBusy,
        ...(isChosen === undefined ? {} : { selected: isChosen }),
      }}
      {...(takesFocus ? {} : { accessible: false, focusable: false })}
      disabled={isDisabled || isBusy}
      onPress={({ nativeEvent }) => {
        onPress?.({ x: nativeEvent.locationX, y: nativeEvent.locationY });
      }}
      {...(onLongPress === undefined ? {} : { onLongPress })}
      onPressIn={() => {
        giveWay(PRESSED_SCALE);
      }}
      onPressOut={() => {
        giveWay(1);
      }}
      style={[...look(isPressed), dims ? { opacity: lit } : { transform: [{ scale }] }]}
      {...(label === undefined ? {} : { accessibilityLabel: label })}
      {...(actions.length === 0
        ? {}
        : {
            accessibilityActions: actions,
            onAccessibilityAction: ({ nativeEvent }: AccessibilityActionEvent) => {
              if (nativeEvent.actionName === "dismiss") {
                dismissal?.onDismiss();
              }

              if (nativeEvent.actionName === "longpress") {
                onLongPress?.();
              }
            },
          })}
    >
      {shown}
    </AnimatedPressable>
  );
};

Button.displayName = "Button";

export { Button };
