import { StyleSheet, Text, View } from "react-native";
import { Button } from "@ValenceMobile/components/Button/Button";
import { Icon } from "@ValenceMobile/components/Icon/Icon";
import { PLAYER_LOOK } from "@ValenceMobile/components/Watching/PLAYER_LOOK";
import type { APlayerActionProps } from "@ValenceMobile/components/Watching/components/APlayerAction/APlayerAction.types";

const styles = StyleSheet.create({
  row: {
    alignItems: "center",
    backgroundColor: PLAYER_LOOK.colours.chip,
    borderRadius: 999,
    flexDirection: "row",
    gap: 8,
    height: 40,
    paddingHorizontal: 16,
  },
  rowChosen: { backgroundColor: PLAYER_LOOK.colours.chipChosen },
});

/**
 * One of the things along the foot of the player, as a soft pill: an icon with its name beside it,
 * the way a television's player names what each control does rather than leaving it to be guessed.
 *
 * @param icon - What it looks like.
 * @param label - What it is called.
 * @param onPress - Told it was pressed.
 * @param isChosen - Whether what it switches is on now, drawn lit and said to be chosen.
 */
const APlayerAction = ({ icon, label, onPress, isChosen }: APlayerActionProps) => (
  <Button
    tone="bare"
    label={label}
    onPress={onPress}
    {...(isChosen === undefined ? {} : { isChosen })}
  >
    <View style={[styles.row, isChosen === true && styles.rowChosen]}>
      <Icon
        of={icon}
        size={20}
        colour={isChosen === true ? PLAYER_LOOK.colours.panel : PLAYER_LOOK.colours.text}
      />
      <Text
        style={[
          PLAYER_LOOK.styles.action,
          isChosen === true && { color: PLAYER_LOOK.colours.panel },
        ]}
        numberOfLines={1}
      >
        {label}
      </Text>
    </View>
  </Button>
);

APlayerAction.displayName = "APlayerAction";

export { APlayerAction };
