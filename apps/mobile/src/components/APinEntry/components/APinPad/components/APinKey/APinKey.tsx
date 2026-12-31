import * as Haptics from "expo-haptics";
import { StyleSheet, View } from "react-native";
import { Button } from "@ValenceMobile/components/Button/Button";
import { useTheColours } from "@ValenceMobile/theme/useTheColours";
import { withAlpha } from "@ValenceCore/functions/withAlpha";
import type { APinKeyProps } from "@ValenceMobile/components/APinEntry/components/APinPad/components/APinKey/APinKey.types";

const LIT_BY = 0.1;

const styles = StyleSheet.create({
  key: {
    alignItems: "center",
    justifyContent: "center",
  },
});

/**
 * One key of the pad a PIN is typed on: a digit on a soft round key, or a quiet key that only draws
 * its mark. Each press gives the lightest tap a phone can, as a key on the system's own keyboard
 * does, and dims the key rather than shrinking it.
 *
 * @param label - What it is called, for a screen reader.
 * @param onPress - What pressing it does.
 * @param onLongPress - What holding it does, where holding does more.
 * @param heldLabel - What holding it is called, for a screen reader.
 * @param tone - How it is drawn.
 * @param side - How wide the key is across.
 * @param isDisabled - Whether it cannot be pressed for now.
 * @param children - What it shows.
 */
const APinKey = ({
  label,
  onPress,
  onLongPress,
  heldLabel,
  tone,
  side,
  isDisabled = false,
  children,
}: APinKeyProps) => {
  const colours = useTheColours();

  return (
    <Button
      tone="bare"
      dims
      label={label}
      isDisabled={isDisabled}
      {...(onLongPress === undefined ? {} : { onLongPress })}
      {...(heldLabel === undefined ? {} : { heldLabel })}
      onPress={() => {
        void Haptics.selectionAsync();
        onPress();
      }}
    >
      <View
        style={[
          styles.key,
          { borderRadius: side / 2, height: side, width: side },
          tone === "digit" && { backgroundColor: withAlpha(colours.text, LIT_BY) },
        ]}
      >
        {children}
      </View>
    </Button>
  );
};

APinKey.displayName = "APinKey";

export { APinKey };
