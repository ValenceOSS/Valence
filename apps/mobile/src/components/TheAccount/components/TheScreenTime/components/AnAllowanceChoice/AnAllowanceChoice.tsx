import { useState } from "react";
import { StyleSheet, View } from "react-native";
import { ChevronsUpDown } from "@keyline-icons/react-native";
import { hoursInWords } from "@ValenceCore/functions/hoursInWords";
import { ABottomSheet } from "@ValenceMobile/components/ABottomSheet/ABottomSheet";
import { Button } from "@ValenceMobile/components/Button/Button";
import { Icon } from "@ValenceMobile/components/Icon/Icon";
import { Words } from "@ValenceMobile/components/Words/Words";
import { ADurationWheels } from "@ValenceMobile/components/ADurationWheels/ADurationWheels";
import { useTheColours } from "@ValenceMobile/theme/useTheColours";
import type { AnAllowanceChoiceProps } from "@ValenceMobile/components/TheAccount/components/TheScreenTime/components/AnAllowanceChoice/AnAllowanceChoice.types";
import { t } from "@ValenceI18n/t";

const MOST_HOURS = 24;

const FIRST = 60;

const styles = StyleSheet.create({
  button: { flex: 1 },
  buttons: { flexDirection: "row", gap: 8 },
  row: {
    alignItems: "center",
    flexDirection: "row",
    gap: 6,
    minHeight: 52,
    paddingHorizontal: 16,
    paddingVertical: 10,
  },
  said: { flex: 1 },
  sheet: { gap: 12, paddingBottom: 12 },
});

/**
 * One day's allowance of screen time, as a row: which days it is for, and the allowance at its end
 * in quieter ink, or no limit. Pressing it opens a sheet of wheels of hours and minutes, up to a
 * whole day, starting from the allowance or an hour where there is none, with a button for no
 * limit beside the one that keeps what the wheels say.
 *
 * @param title - Which days it is for, heading the sheet too.
 * @param value - The allowance now, in minutes, or nothing for no limit.
 * @param onChange - Told the allowance chosen, in minutes, or nothing for no limit.
 */
const AnAllowanceChoice = ({ title, value, onChange }: AnAllowanceChoiceProps) => {
  const colours = useTheColours();
  const [isOpen, setIsOpen] = useState(false);
  const [chosen, setChosen] = useState(value ?? FIRST);
  const said = value === null ? t("common.noLimit") : hoursInWords(value / 60);

  const keep = (minutes: number | null) => {
    setIsOpen(false);

    if (minutes !== value) {
      onChange(minutes);
    }
  };

  return (
    <>
      <Button
        tone="bare"
        label={`${title}, ${said}`}
        onPress={() => {
          setChosen(value ?? FIRST);
          setIsOpen(true);
        }}
      >
        <View style={styles.row}>
          <View style={styles.said}>
            <Words>{title}</Words>
          </View>
          <Words tone="muted">{said}</Words>
          <Icon of={ChevronsUpDown} colour={colours.textMuted} size={14} />
        </View>
      </Button>

      <ABottomSheet
        isOpen={isOpen}
        label={title}
        title={title}
        onClose={() => {
          setIsOpen(false);
        }}
      >
        <View style={styles.sheet}>
          <ADurationWheels minutes={chosen} mostHours={MOST_HOURS} onChange={setChosen} />
          <View style={styles.buttons}>
            <View style={styles.button}>
              <Button
                tone="quiet"
                isWide
                onPress={() => {
                  keep(null);
                }}
              >
                {t("common.noLimit")}
              </Button>
            </View>
            <View style={styles.button}>
              <Button
                tone="bold"
                isWide
                onPress={() => {
                  keep(chosen);
                }}
              >
                {t("common.done")}
              </Button>
            </View>
          </View>
        </View>
      </ABottomSheet>
    </>
  );
};

AnAllowanceChoice.displayName = "AnAllowanceChoice";

export { AnAllowanceChoice };
