import { StyleSheet, View } from "react-native";
import { AGroup } from "@ValenceMobile/components/AGroup/AGroup";
import { AControlRow } from "@ValenceMobile/components/AControlRow/AControlRow";
import { Words } from "@ValenceMobile/components/Words/Words";
import { useWakingThisPhone } from "@ValenceMobile/push/useWakingThisPhone";
import { t } from "@ValenceI18n/t";

const styles = StyleSheet.create({
  row: { gap: 2, paddingHorizontal: 16, paddingVertical: 14 },
});

/**
 * Whether this phone is told about requests that are ready, new arrivals and invitations, with the
 * switch that turns it on or off. Where the server's administrator has not turned phone
 * notifications on, it says so rather than offering a switch that could do nothing.
 */
const ThisPhonesNotifications = () => {
  const waking = useWakingThisPhone();

  return (
    <AGroup>
      {waking.isOffered ? (
        <AControlRow
          title={t("phone.thisPhonesNotifications.notificationsOnThisPhone")}
          detail={t("phone.thisPhonesNotifications.whenARequestIsReadySomethingArrives")}
          label={t("phone.thisPhonesNotifications.notificationsOnThisPhone")}
          isOn={waking.isOn}
          onToggle={(isOn) => {
            void (isOn ? waking.turnOn() : waking.turnOff());
          }}
        />
      ) : (
        <View style={styles.row}>
          <Words>{t("phone.thisPhonesNotifications.notificationsOnThisPhone")}</Words>
          <Words size="small" tone="muted">
            {t("phone.thisPhonesNotifications.yourServerHasNotTurnedThemOn")}
          </Words>
        </View>
      )}
    </AGroup>
  );
};

ThisPhonesNotifications.displayName = "ThisPhonesNotifications";

export { ThisPhonesNotifications };
