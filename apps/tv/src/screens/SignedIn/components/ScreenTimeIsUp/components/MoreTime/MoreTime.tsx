import { useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import { Minus, Plus } from "@keyline-icons/react-native";
import { durationWheels } from "@ValenceClient/screenTime/durationWheels";
import { useGivingMoreTime } from "@ValenceClient/screenTime/useGivingMoreTime";
import { hoursInWords } from "@ValenceCore/functions/hoursInWords";
import { Button } from "@ValenceTv/components/Button/Button";
import { PinPad } from "@ValenceTv/components/PinPad/PinPad";
import { PIN_DIGITS } from "@ValenceContracts/constants/PIN_DIGITS";
import { useMenuToClose } from "@ValenceTv/navigation/useMenuToClose";
import { lineOnAndroid } from "@ValenceTv/theme/lineOnAndroid";
import { tokens } from "@ValenceTv/theme/tokens";
import type { MoreTimeProps } from "@ValenceTv/screens/SignedIn/components/ScreenTimeIsUp/components/MoreTime/MoreTime.types";
import { t } from "@ValenceI18n/t";
import { FONT_FAMILIES } from "@ValenceNative/theme/FONT_FAMILIES";

const MOST_HOURS = 12;

/**
 * How the account's owner adds screen time for the profile watching there and then, as the web and
 * the phone add it: how much, from a row of 15 min, 30 min and 1 h, or any length in fives on a
 * custom choice stepped up and down with the remote, its less under the first choice and its more
 * under the last so the remote goes down to whichever is nearer, and their PIN, pressed on a pad of
 * digits where the remote starts and sent the moment its last digit is in. Menu puts it away again, as cancelling does.
 *
 * @param onCancel - Told the owner is not adding time after all.
 */
const MoreTime = ({ onCancel }: MoreTimeProps) => {
  const giving = useGivingMoreTime();
  const [isCustom, setIsCustom] = useState(false);
  const { step, kept } = durationWheels(giving.minutes, MOST_HOURS);

  useMenuToClose(onCancel);

  return (
    <View style={styles.form}>
      <Text style={styles.note}>{t("screens.screenTime.theOwnerCanGiveMoreTime")}</Text>

      <View style={styles.choices}>
        {giving.choices.map((each) => (
          <View key={each} style={styles.choice}>
            <Button
              label={hoursInWords(each / 60)}
              variant={!isCustom && each === giving.minutes ? "primary" : "soft"}
              isWide
              onPress={() => {
                setIsCustom(false);
                giving.choose(each);
              }}
            />
          </View>
        ))}
        <View style={styles.choice}>
          <Button
            label={t("screens.adminArea.addLibraryDialog.custom")}
            variant={isCustom ? "primary" : "soft"}
            isWide
            onPress={() => {
              setIsCustom(true);
            }}
          />
        </View>
      </View>

      {isCustom ? (
        <View style={styles.stepper}>
          <View style={styles.step}>
            <Button
              label={t("phone.theScreenTime.fiveMinutesLess")}
              icon={Minus}
              isIconOnly
              variant="soft"
              onPress={() => {
                giving.choose(kept(giving.minutes - step));
              }}
            />
          </View>
          <Text style={styles.length}>{hoursInWords(giving.minutes / 60)}</Text>
          <View style={styles.step}>
            <Button
              label={t("phone.theScreenTime.fiveMinutesMore")}
              icon={Plus}
              isIconOnly
              variant="soft"
              onPress={() => {
                giving.choose(kept(giving.minutes + step));
              }}
            />
          </View>
        </View>
      ) : null}

      <Text style={styles.note}>{t("screens.screenTime.ownersPin")}</Text>

      <PinPad
        value={giving.pin}
        digits={PIN_DIGITS}
        onValueChange={giving.typePin}
        onFull={(pin) => {
          void giving.give(pin);
        }}
        isWrong={giving.problem !== null}
        isDisabled={giving.isSending}
        hasPreferredFocus
      />

      {giving.problem === null ? null : <Text style={styles.problem}>{giving.problem}</Text>}

      <View style={styles.ways}>
        <Button label={t("common.cancel")} variant="soft" isWide onPress={onCancel} />
      </View>
    </View>
  );
};

MoreTime.displayName = "MoreTime";

const styles = StyleSheet.create({
  form: { alignSelf: "stretch", gap: tokens.space.md },
  choices: { flexDirection: "row", gap: tokens.space.sm },
  choice: { flex: 1 },
  stepper: { flexDirection: "row", alignItems: "center", gap: tokens.space.sm },
  step: { flex: 1, alignItems: "center" },
  length: {
    flex: 2,
    fontFamily: FONT_FAMILIES.sans,
    color: tokens.colours.text,
    fontSize: tokens.type.heading,
    ...lineOnAndroid(tokens.type.heading),
    fontWeight: "600",
    textAlign: "center",
  },
  note: {
    fontFamily: FONT_FAMILIES.sans,
    color: tokens.colours.muted,
    fontSize: tokens.type.small,
    lineHeight: 32,
    textAlign: "center",
  },
  problem: {
    fontFamily: FONT_FAMILIES.sans,
    color: tokens.colours.danger,
    fontSize: tokens.type.small,
    ...lineOnAndroid(tokens.type.small),
    textAlign: "center",
  },
  ways: { gap: tokens.space.md },
});

export { MoreTime };
