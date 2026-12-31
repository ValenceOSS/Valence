import { Check, LogOut } from "@keyline-icons/react-native";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { Alert, StyleSheet, View } from "react-native";
import { endDevice, fetchDevices, renameDevice } from "@ValenceClient/account/fetchDevices";
import { namesOfSignedInDevice } from "@ValenceClient/account/namesOfSignedInDevice";
import { saidWhen } from "@ValenceClient/format/saidWhen";
import { useWhatIMayDo } from "@ValenceClient/session/useWhatIMayDo";
import { nameTheDevice } from "@ValenceCore/functions/nameTheDevice";
import { AGroup } from "@ValenceMobile/components/AGroup/AGroup";
import { AnAccountRow } from "@ValenceMobile/components/AnAccountRow/AnAccountRow";
import { ASpinner } from "@ValenceMobile/components/ASpinner/ASpinner";
import { DEVICES } from "@ValenceMobile/components/TheAccount/DEVICES";
import { TextField } from "@ValenceMobile/components/TextField/TextField";
import { Words } from "@ValenceMobile/components/Words/Words";
import { useTheColours } from "@ValenceMobile/theme/useTheColours";
import { t } from "@ValenceI18n/t";
import { translateMessage } from "@ValenceI18n/translateMessage";
import type { TheDeviceProps } from "@ValenceMobile/components/TheAccount/components/TheDevice/TheDevice.types";

const styles = StyleSheet.create({
  section: { gap: 10, padding: 16 },
});

/**
 * One device signed in to this account: when it signed in, when it was last used and from where, a
 * name of the owner's own for it, and — for any but this phone — a way to sign it out, which goes
 * back to the devices once it is signed out and says so where it could not be.
 *
 * @param deviceId - Which device.
 * @param onGone - Told it was signed out.
 */
const TheDevice = ({ deviceId, onGone }: TheDeviceProps) => {
  const cache = useQueryClient();
  const colours = useTheColours();
  const { isDemo } = useWhatIMayDo();
  const devices = useQuery({ queryKey: DEVICES, queryFn: fetchDevices });
  const device = devices.data?.find((one) => one.id === deviceId) ?? null;
  const [name, setName] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [refusal, setRefusal] = useState<string | null>(null);
  const [isStillIn, setIsStillIn] = useState(false);

  if (device === null) {
    return (
      <AGroup>
        <View style={styles.section}>
          {devices.isPending ? (
            <ASpinner colour={colours.textMuted} />
          ) : (
            <Words tone="danger">{t("common.thoseCouldNotBeRead")}</Words>
          )}
        </View>
      </AGroup>
    );
  }

  const ownName =
    device.identity === null
      ? namesOfSignedInDevice(device).device
      : translateMessage(nameTheDevice(device.identity));
  const typed = name ?? device.renamed ?? "";
  const isChanged = typed.trim() !== (device.renamed ?? "");
  const lastActive = saidWhen(device.lastActiveAt ?? device.signedInAt);
  const signedIn = saidWhen(device.signedInAt);

  const save = async () => {
    if (!isChanged || isSaving) {
      return;
    }

    setIsSaving(true);
    setRefusal(null);

    const isRenamed = await renameDevice(device.id, typed.trim() === "" ? null : typed.trim());

    if (isRenamed) {
      await cache.invalidateQueries({ queryKey: DEVICES });
      setName(null);
    } else {
      setRefusal(t("screens.accountArea.deviceList.thatDeviceCouldNotBeRenamed"));
    }

    setIsSaving(false);
  };

  const end = () => {
    Alert.alert(
      t("common.signThisDeviceOut"),
      t("common.nameWillBeSignedOutAnd", { name: namesOfSignedInDevice(device).device }),
      [
        { text: t("common.keepIt"), style: "cancel" },
        {
          text: t("common.signOut"),
          style: "destructive",
          onPress: () => {
            setIsStillIn(false);
            void endDevice(device.id).then(async (isEnded) => {
              if (!isEnded) {
                setIsStillIn(true);

                return;
              }

              await cache.invalidateQueries({ queryKey: DEVICES });
              onGone();
            });
          },
        },
      ],
    );
  };

  return (
    <>
      <AGroup>
        <View style={styles.section}>
          <Words>
            {device.isActiveNow
              ? t("screens.adminArea.overviewPanel.activeNow")
              : lastActive === null
                ? null
                : t("common.lastActiveWhen", { lastActiveAt: lastActive })}
          </Words>
          {signedIn === null ? null : (
            <Words size="small" tone="muted">
              {t("screens.accountArea.deviceList.signedInWhen", { when: signedIn })}
            </Words>
          )}
          {device.address === null ? null : (
            <Words size="small" tone="muted">
              {device.address}
            </Words>
          )}
        </View>
      </AGroup>

      {isDemo ? null : (
        <AGroup title={t("screens.accountArea.deviceList.renameThisDevice")}>
          <View style={styles.section}>
            <TextField
              label={t("common.name")}
              value={typed}
              onValueChange={setName}
              placeholder={ownName}
              onSubmit={() => {
                void save();
              }}
            />
            <Words size="small" tone="muted">
              {t("screens.accountArea.deviceList.leaveItEmptyToGoBack", { name: ownName })}
            </Words>
            {refusal === null ? null : <Words tone="danger">{refusal}</Words>}
          </View>
          <AnAccountRow
            icon={Check}
            says={t("common.save")}
            isBusy={isSaving}
            isDisabled={!isChanged}
            onPress={() => {
              void save();
            }}
          />
        </AGroup>
      )}

      {device.isCurrent || isDemo ? null : (
        <AGroup>
          <AnAccountRow icon={LogOut} says={t("common.signItOut")} isDestructive onPress={end} />
          {isStillIn ? (
            <View style={styles.section}>
              <Words tone="danger">{t("error.common.thatCouldNotBeDone")}</Words>
            </View>
          ) : null}
        </AGroup>
      )}
    </>
  );
};

TheDevice.displayName = "TheDevice";

export { TheDevice };
