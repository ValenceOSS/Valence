import { StyleSheet, Text, View } from "react-native";
import { ChevronRight } from "@keyline-icons/react-native";
import { SidePanel } from "@ValenceTv/components/SidePanel/SidePanel";
import { Focusable } from "@ValenceTv/components/Focusable/Focusable";
import { Icon } from "@ValenceTv/components/Icon/Icon";
import { lineOnAndroid } from "@ValenceTv/theme/lineOnAndroid";
import { tokens } from "@ValenceTv/theme/tokens";
import type { SettingsMenuProps } from "@ValenceTv/screens/Player/components/SettingsMenu/SettingsMenu.types";
import { t } from "@ValenceI18n/t";
import { FONT_FAMILIES } from "@ValenceNative/theme/FONT_FAMILIES";

/**
 * The player's settings, gathered in one panel down the right of the picture as the web's player
 * gathers them: each setting on its own row — the quality it is sent at, the sound, the subtitles,
 * how fast it plays — with what it is set to now on the right. Choosing a row opens its choices in
 * the same place; Menu closes the panel without changing anything.
 *
 * @param title - What the settings are of, where they are not the player's own.
 * @param settings - The settings there are, each with what it is set to now.
 * @param onOpen - Told which setting was chosen, to show its choices.
 * @param cameFrom - The setting whose choices were just closed, for the remote to come back to, rather
 *   than the first.
 */
const SettingsMenu = ({
  title = t("common.settings"),
  settings,
  onOpen,
  cameFrom = null,
}: SettingsMenuProps) => {
  const startsAt = settings.some((setting) => setting.id === cameFrom) ? cameFrom : settings[0]?.id;

  return (
    <SidePanel title={title}>
      {settings.map((setting) => (
        <Focusable
          key={setting.id}
          label={`${setting.label}, ${setting.value}`}
          scale={1}
          hasPreferredFocus={setting.id === startsAt}
          onPress={() => {
            onOpen(setting.id);
          }}
        >
          {(isFocused) => {
            const ink = isFocused ? tokens.colours.onWhite : tokens.colours.text;
            const quiet = isFocused ? tokens.colours.onWhite : tokens.colours.muted;

            return (
              <View style={[styles.row, isFocused && styles.focused]}>
                <Text style={[styles.label, { color: ink }]}>{setting.label}</Text>
                <Text numberOfLines={1} style={[styles.value, { color: quiet }]}>
                  {setting.value}
                </Text>
                <Icon of={ChevronRight} size={26} colour={quiet} />
              </View>
            );
          }}
        </Focusable>
      ))}
    </SidePanel>
  );
};

SettingsMenu.displayName = "SettingsMenu";

const styles = StyleSheet.create({
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: tokens.space.md,
    paddingHorizontal: tokens.space.md,
    paddingVertical: tokens.space.sm,
    borderRadius: tokens.radii.lg,
  },
  focused: { backgroundColor: "#ffffff", borderRadius: tokens.radii.lg },
  label: {
    fontFamily: FONT_FAMILIES.sans,
    fontSize: tokens.type.body,
    ...lineOnAndroid(tokens.type.body),
    fontWeight: "600",
  },
  value: {
    fontFamily: FONT_FAMILIES.sans,
    flex: 1,
    textAlign: "right",
    fontSize: tokens.type.body,
    ...lineOnAndroid(tokens.type.body),
  },
});

export { SettingsMenu };
