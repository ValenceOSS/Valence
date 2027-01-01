import { DeviceEventEmitter, StyleSheet, TextInput, View } from "react-native";
import { FIELD_FOCUSED } from "@ValenceMobile/components/Screen/FIELD_FOCUSED";
import { Button } from "@ValenceMobile/components/Button/Button";
import { Icon } from "@ValenceMobile/components/Icon/Icon";
import { useTheColours } from "@ValenceMobile/theme/useTheColours";
import { FONTS } from "@ValenceNative/theme/FONTS";
import type {
  TextFieldFills,
  TextFieldProps,
} from "@ValenceMobile/components/TextField/TextField.types";
import { Words } from "@ValenceMobile/components/Words/Words";
import { theColours } from "@ValenceMobile/theme/theColours";
import { withAlpha } from "@ValenceCore/functions/withAlpha";

const EDGE_IN_THE_DARK = 0.4;

const EDGE_IN_THE_LIGHT = 0.55;

const styles = StyleSheet.create({
  action: { paddingHorizontal: 16, paddingVertical: 14 },
  divider: { alignSelf: "stretch", marginVertical: 12, width: StyleSheet.hairlineWidth },
  field: {
    includeFontPadding: false,
    borderRadius: 10,
    borderWidth: 1,
    fontFamily: FONTS.sans.medium,
    fontSize: 16,
    paddingHorizontal: 14,
    paddingVertical: 15,
  },
  labelled: { gap: 8 },
  holding: { alignItems: "center", flexDirection: "row", padding: 0 },
  bare: { borderWidth: 0, flex: 1, paddingHorizontal: 0, paddingVertical: 12 },
  inside: { backgroundColor: "transparent", borderWidth: 0, flex: 1 },
  offScreen: { height: 1, opacity: 0, position: "absolute", width: 1 },
});

const CONTENT_TYPES = {
  username: "username",
  password: "password",
  newPassword: "newPassword",
  url: "URL",
  oneTimeCode: "oneTimeCode",
  none: "none",
} as const;

const AUTOCOMPLETES = {
  username: "username",
  password: "current-password",
  newPassword: "new-password",
  url: "url",
  oneTimeCode: "one-time-code",
  none: "off",
} as const;

/**
 * What a field holds, as the system's password and code autofill understands it, from what it was
 * told or else from how it is typed into.
 *
 * @param fills - What it was told the field holds, where it was.
 * @param keyboard - Which keyboard it asks for.
 * @param isSecret - Whether what is typed is hidden.
 * @returns What it holds.
 */
const whatItFills = (
  fills: TextFieldFills | undefined,
  keyboard: TextFieldProps["keyboard"],
  isSecret: boolean,
): TextFieldFills =>
  fills ??
  (keyboard === "code"
    ? "oneTimeCode"
    : keyboard === "url"
      ? "url"
      : isSecret
        ? "password"
        : "none");

/**
 * The only thing on a phone that owns typing.
 *
 * Named by its label rather than by a placeholder, because a placeholder disappears the moment
 * somebody starts typing and takes the only description of the field with it. Its box is solid,
 * whatever is drawn behind it, with an edge that stands out from the page as clearly as a control
 * has to, so the place to type is plain to see.
 *
 * @param label - What the field is for.
 * @param value - What is in it.
 * @param onValueChange - Told what somebody typed.
 * @param placeholder - What to show while it is empty.
 * @param isSecret - Whether what is typed should be hidden.
 * @param keyboard - Which keyboard suits what is being typed.
 * @param onSubmit - Told they pressed the key that means done.
 * @param onLeave - Told they left the field, by moving on or putting the keyboard away.
 * @param action - Another way to fill it, offered at its end past a divider — a camera for a code
 *   that is on a screen across the room.
 * @param isBare - Whether it is drawn without its own box, inside something that already is one.
 * @param isLabelHidden - Whether its label is left to a screen reader, for a field such as search
 *   whose purpose is already plain from where it sits.
 * @param fills - What it holds, for the system's password and code autofill: a username or
 *   password saved for this server, a code from a message. Taken from the keyboard and whether it
 *   is secret where it is not said.
 * @param isOffScreen - Whether it is kept out of sight, for the account name a password belongs
 *   to on a screen that only asks for the password, so a saved password has a name to be saved
 *   under.
 * @param hasFocusOnMount - Whether it takes the keyboard as it appears, for a field somebody asked
 *   to see.
 * @param hint - A line under it saying what goes in it, read out with it.
 */
const TextField = ({
  label,
  value,
  onValueChange,
  placeholder,
  isSecret = false,
  keyboard = "default",
  onSubmit,
  onLeave,
  action,
  isLabelHidden = false,
  isBare = false,
  fills,
  isOffScreen = false,
  hasFocusOnMount = false,
  hint,
}: TextFieldProps) => {
  const holds = whatItFills(fills, keyboard, isSecret);
  const colours = useTheColours();
  const isDark = colours.surface === theColours.dark.surface;
  const ground = {
    backgroundColor: colours.surfaceRaised,
    borderColor: withAlpha(colours.text, isDark ? EDGE_IN_THE_DARK : EDGE_IN_THE_LIGHT),
  };

  const typing = (
    <TextInput
      accessibilityLabel={label}
      {...(hint === undefined ? {} : { accessibilityHint: hint })}
      autoFocus={hasFocusOnMount}
      autoCapitalize="none"
      autoCorrect={false}
      keyboardType={keyboard === "url" ? "url" : keyboard === "code" ? "number-pad" : "default"}
      textContentType={CONTENT_TYPES[holds]}
      autoComplete={AUTOCOMPLETES[holds]}
      returnKeyType={keyboard === "search" ? "search" : "default"}
      clearButtonMode={keyboard === "search" ? "while-editing" : "never"}
      onChangeText={onValueChange}
      onFocus={() => {
        DeviceEventEmitter.emit(FIELD_FOCUSED);
      }}
      placeholderTextColor={colours.textMuted}
      secureTextEntry={isSecret}
      style={[
        styles.field,
        isBare ? styles.bare : ground,
        { color: colours.text },
        action !== undefined && styles.inside,
        isOffScreen && styles.offScreen,
      ]}
      {...(isOffScreen
        ? {
            accessibilityElementsHidden: true,
            importantForAccessibility: "no-hide-descendants" as const,
            pointerEvents: "none" as const,
          }
        : {})}
      value={value}
      {...(placeholder === undefined || (placeholder === label && !isLabelHidden && !isBare)
        ? {}
        : { placeholder })}
      {...(onSubmit === undefined ? {} : { onSubmitEditing: onSubmit })}
      {...(onLeave === undefined ? {} : { onBlur: onLeave })}
    />
  );

  const boxed =
    action === undefined ? (
      typing
    ) : (
      <View style={[styles.field, styles.holding, ground]}>
        {typing}
        <View style={[styles.divider, { backgroundColor: colours.border }]} />
        <Button tone="bare" label={action.label} onPress={action.onPress}>
          <View style={styles.action}>
            <Icon of={action.icon} colour={colours.text} />
          </View>
        </Button>
      </View>
    );

  if (isBare || isLabelHidden || isOffScreen) {
    return boxed;
  }

  return (
    <View style={styles.labelled}>
      <Words size="small" isStrong>
        {label}
      </Words>
      {boxed}
      {hint === undefined ? null : (
        <Words size="small" tone="muted">
          {hint}
        </Words>
      )}
    </View>
  );
};

TextField.displayName = "TextField";

export { TextField };
