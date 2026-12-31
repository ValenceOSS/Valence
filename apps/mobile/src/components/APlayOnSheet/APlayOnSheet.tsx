import { StyleSheet, View } from "react-native";
import { ChevronRight, Tv } from "@keyline-icons/react-native";
import { useVideoDevices } from "@ValenceClient/video/useVideoDevices";
import { ASheet } from "@ValenceMobile/components/ASheet/ASheet";
import { Button } from "@ValenceMobile/components/Button/Button";
import { Icon } from "@ValenceMobile/components/Icon/Icon";
import { Words } from "@ValenceMobile/components/Words/Words";
import { useTheColours } from "@ValenceMobile/theme/useTheColours";
import { withAlpha } from "@ValenceCore/functions/withAlpha";
import type { APlayOnSheetProps } from "@ValenceMobile/components/APlayOnSheet/APlayOnSheet.types";
import { t } from "@ValenceI18n/t";
import { playOnTelevision } from "@ValenceMobile/playback/playOnTelevision";

const styles = StyleSheet.create({
  device: {
    alignItems: "center",
    borderRadius: 14,
    flexDirection: "row",
    gap: 12,
    paddingHorizontal: 14,
    paddingVertical: 12,
  },
  devices: { gap: 8 },
  said: { flex: 1, gap: 2 },
});

/**
 * Sends a title to one of this person's televisions, as the web's Play on does, and makes this
 * phone that television's remote, bringing the remote up as the sheet goes. A television shows here
 * once Valence is open on it and signed in to the same account.
 *
 * @param media - The title to send, or null while the sheet is put away.
 * @param startSeconds - Where to start it.
 * @param onClose - Told to put the sheet away.
 * @param onSent - Told once the title is on its way to a television, to bring up its remote.
 */
const APlayOnSheet = ({ media, startSeconds, onClose, onSent }: APlayOnSheetProps) => {
  const colours = useTheColours();
  const televisions = useVideoDevices(media !== null).filter((device) => device.kind === "tv");

  return (
    <ASheet isOpen={media !== null} title={t("common.playOn")} onClose={onClose}>
      {televisions.length === 0 ? (
        <Words tone="muted">{t("screens.playOnDialog.openValenceOnYourAppleTV")}</Words>
      ) : (
        <View style={styles.devices}>
          {televisions.map((device) => (
            <Button
              key={device.clientId}
              tone="bare"
              label={t("common.playOnLabel", { label: device.label })}
              onPress={() => {
                if (media === null) {
                  return;
                }

                playOnTelevision(device, media.id, startSeconds);
                onClose();
                onSent();
              }}
            >
              <View style={[styles.device, { backgroundColor: withAlpha(colours.text, 0.08) }]}>
                <Icon of={Tv} colour={colours.text} />
                <View style={styles.said}>
                  <Words lines={1}>{device.label}</Words>
                  <Words size="small" tone="muted" lines={1}>
                    {device.nowWatching === null
                      ? t("screens.playOnDialog.notPlayingAnything")
                      : `${device.nowWatching.isPlaying ? t("common.playing") : t("common.pausedOn")} ${device.nowWatching.title}`}
                  </Words>
                </View>
                <Icon of={ChevronRight} colour={colours.textMuted} />
              </View>
            </Button>
          ))}
        </View>
      )}
    </ASheet>
  );
};

APlayOnSheet.displayName = "APlayOnSheet";

export { APlayOnSheet };
