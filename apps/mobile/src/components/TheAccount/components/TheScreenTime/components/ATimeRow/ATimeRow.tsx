import { Platform, StyleSheet, View } from "react-native";
import { DatePicker, Host } from "@expo/ui/swift-ui";
import { datePickerStyle, labelsHidden } from "@expo/ui/swift-ui/modifiers";
import { Minus, Plus } from "@keyline-icons/react-native";
import { clockTimeOf } from "@ValenceClient/screenTime/clockTimeOf";
import { Button } from "@ValenceMobile/components/Button/Button";
import { Words } from "@ValenceMobile/components/Words/Words";
import type { ATimeRowProps } from "@ValenceMobile/components/TheAccount/components/TheScreenTime/components/ATimeRow/ATimeRow.types";
import { t } from "@ValenceI18n/t";

const STEP = 15;

const DAY = 24 * 60;

const styles = StyleSheet.create({
  row: {
    alignItems: "center",
    flexDirection: "row",
    gap: 12,
    minHeight: 52,
    paddingHorizontal: 16,
    paddingVertical: 8,
  },
  said: { flex: 1, gap: 4 },
  stepper: { alignItems: "center", flexDirection: "row", gap: 8 },
});

/**
 * A minute of the day as a date the system's own time picker holds, on a day of no account.
 *
 * @param minute - Minutes since midnight.
 * @returns The date.
 */
const dateOf = (minute: number) => new Date(2000, 0, 1, Math.floor(minute / 60), minute % 60);

/**
 * One time of day, as a row: what it is, and the time beside it, which on an iPhone is the system's
 * own compact picker, opening onto its wheels, and elsewhere steps a quarter of an hour either way.
 * A problem with the time chosen shows beneath what it is.
 *
 * @param title - What the time is, which also names the picker for anybody who cannot see it.
 * @param minute - The time, in minutes since midnight.
 * @param problem - What is wrong with it, or nothing.
 * @param onChange - Told the time chosen, in minutes since midnight.
 */
const ATimeRow = ({ title, minute, problem, onChange }: ATimeRowProps) => (
  <View style={styles.row}>
    <View style={styles.said}>
      <Words>{title}</Words>
      {problem === null ? null : (
        <Words size="small" tone="danger">
          {problem}
        </Words>
      )}
    </View>

    {Platform.OS === "ios" ? (
      <Host matchContents>
        <DatePicker
          title={title}
          selection={dateOf(minute)}
          displayedComponents={["hourAndMinute"]}
          onDateChange={(date) => {
            onChange(date.getHours() * 60 + date.getMinutes());
          }}
          modifiers={[datePickerStyle("compact"), labelsHidden()]}
        />
      </Host>
    ) : (
      <View style={styles.stepper}>
        <Button
          tone="quiet"
          icon={Minus}
          label={t("phone.theScreenTime.fieldEarlier", { field: title })}
          onPress={() => {
            onChange((minute - STEP + DAY) % DAY);
          }}
        />
        <Words>{clockTimeOf(minute)}</Words>
        <Button
          tone="quiet"
          icon={Plus}
          label={t("phone.theScreenTime.fieldLater", { field: title })}
          onPress={() => {
            onChange((minute + STEP) % DAY);
          }}
        />
      </View>
    )}
  </View>
);

ATimeRow.displayName = "ATimeRow";

export { ATimeRow };
