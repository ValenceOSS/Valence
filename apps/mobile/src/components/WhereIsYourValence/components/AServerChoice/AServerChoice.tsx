import { ChevronRight } from "@keyline-icons/react-native";
import { useState } from "react";
import { StyleSheet, View } from "react-native";
import { Button } from "@ValenceMobile/components/Button/Button";
import { Icon } from "@ValenceMobile/components/Icon/Icon";
import { ALayersMark } from "@ValenceMobile/components/ALayersMark/ALayersMark";
import { ARemotePicture } from "@ValenceMobile/components/ARemotePicture/ARemotePicture";
import { Words } from "@ValenceMobile/components/Words/Words";
import { useTheColours } from "@ValenceMobile/theme/useTheColours";
import { withAlpha } from "@ValenceCore/functions/withAlpha";
import type { AServerChoiceProps } from "@ValenceMobile/components/WhereIsYourValence/components/AServerChoice/AServerChoice.types";
import { t } from "@ValenceI18n/t";
import { useHowLargeToDraw } from "@ValenceMobile/hooks/useHowLargeToDraw";

const MARK_HIGH = 24;

const ON_A_PICTURE = "#ffffff";

const ON_A_PICTURE_QUIET = "rgba(255, 255, 255, 0.72)";

const TWO_LINES = "\u00a0";

const WIDER_BY = 140 / 132;

const styles = StyleSheet.create({
  row: {
    overflow: "hidden",
    alignItems: "center",
    borderRadius: 14,
    flexDirection: "row",
    gap: 12,
    paddingHorizontal: 16,
    paddingVertical: 14,
  },
  said: { flex: 1 },
  backdrop: {
    position: "absolute",
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    backgroundColor: "#000000",
  },
  picture: { position: "absolute", top: -16, right: -16, bottom: -16, left: -16, opacity: 0.55 },
  dims: {
    position: "absolute",
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    backgroundColor: "rgba(0, 0, 0, 0.4)",
  },
  room: { gap: 2, opacity: 0 },
  lines: {
    position: "absolute",
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    gap: 2,
    justifyContent: "center",
  },
  logo: { width: MARK_HIGH, height: MARK_HIGH, borderRadius: 6 },
});

/**
 * One Valence to choose, as the desktop lists the ones it found on the network and the ones it has
 * used before: its logo, what it is called and the address it answers on, pressed to use it. Where
 * it is called by its address, the address is not said twice, though it is as tall as the rest.
 * Behind it, where the server has one, is the picture behind its sign-in screen, blurred, faded
 * onto black and darkened, with its words light whatever the phone's theme, so they read over any
 * picture, even one that is pure white. One with no logo, or whose logo cannot be read, shows
 * Valence's layers.
 *
 * @param name - What it is called.
 * @param address - Where it answers.
 * @param logo - Where its logo is, or nothing where it has none or has not said.
 * @param backdrop - Where the picture behind its sign-in screen is, or nothing.
 * @param onChoose - Told its address.
 */
const AServerChoice = ({ name, address, logo, backdrop = null, onChoose }: AServerChoiceProps) => {
  const colours = useTheColours();
  const larger = useHowLargeToDraw();
  const shown = address.replace(/^https?:\/\//u, "");
  const [missing, setMissing] = useState<ReadonlySet<string>>(() => new Set());
  const isMissing = (picture: string) => () => {
    setMissing((was) => new Set(was).add(picture));
  };
  const hasBackdrop = backdrop !== null && !missing.has(backdrop);
  const ink = hasBackdrop ? ON_A_PICTURE : colours.text;
  const quiet = hasBackdrop ? ON_A_PICTURE_QUIET : colours.textMuted;

  return (
    <Button
      tone="bare"
      label={t("phone.whereIsYourValence.aServerChoice.useName", { name })}
      onPress={() => {
        onChoose(address);
      }}
    >
      <View style={[styles.row, { backgroundColor: withAlpha(colours.text, 0.08) }]}>
        {backdrop === null || !hasBackdrop ? null : (
          <View
            style={styles.backdrop}
            pointerEvents="none"
            accessibilityElementsHidden
            importantForAccessibility="no-hide-descendants"
          >
            <ARemotePicture
              uri={backdrop}
              style={styles.picture}
              blur={30}
              onMissing={isMissing(backdrop)}
            />
            <View style={styles.dims} />
          </View>
        )}

        {logo === null || missing.has(logo) ? (
          <ALayersMark
            width={MARK_HIGH * WIDER_BY * larger}
            height={MARK_HIGH * larger}
            ink={ink}
            label={t("common.valence")}
          />
        ) : (
          <ARemotePicture
            uri={logo}
            fit="contain"
            style={[styles.logo, { width: MARK_HIGH * larger, height: MARK_HIGH * larger }]}
            label={t("common.logoOfName", { name })}
            onMissing={isMissing(logo)}
          />
        )}

        <View style={styles.said}>
          <View
            style={styles.room}
            accessibilityElementsHidden
            importantForAccessibility="no-hide-descendants"
          >
            <Words lines={1}>{TWO_LINES}</Words>
            <Words size="small" lines={1}>
              {TWO_LINES}
            </Words>
          </View>

          <View style={styles.lines}>
            <Words lines={1} colour={ink}>
              {name}
            </Words>
            {name === shown ? null : (
              <Words size="small" lines={1} colour={quiet}>
                {shown}
              </Words>
            )}
          </View>
        </View>

        <Icon of={ChevronRight} colour={quiet} />
      </View>
    </Button>
  );
};

AServerChoice.displayName = "AServerChoice";

export { AServerChoice };
