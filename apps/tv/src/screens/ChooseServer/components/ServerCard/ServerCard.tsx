import { useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import { Image } from "expo-image";
import { Focusable } from "@ValenceTv/components/Focusable/Focusable";
import { Icon } from "@ValenceTv/components/Icon/Icon";
import { LayersMark } from "@ValenceTv/components/LayersMark/LayersMark";
import { lineFor } from "@ValenceTv/theme/lineFor";
import { tokens } from "@ValenceTv/theme/tokens";
import type { ServerCardProps } from "@ValenceTv/screens/ChooseServer/components/ServerCard/ServerCard.types";
import { t } from "@ValenceI18n/t";
import { FONT_FAMILIES } from "@ValenceNative/theme/FONT_FAMILIES";

const TILE = { width: 320, height: 300 };

const BADGE = 110;

const LOGO = 64;

const MARK = { width: 56, height: 52 };

/**
 * One choice on the way in, as a tile in a row the way the faces are: a server's logo, or Valence's
 * layers where it has none or its logo cannot be read, or else an icon for what the tile does; its
 * name, and beneath it its address, with a green dot for one that answered on the network just
 * now. The tile lifts and lights white while the remote is on it.
 *
 * @param name - What the server calls itself, or its address where that is all there is.
 * @param address - Its address, written beneath the name, or nothing where the name says it all.
 * @param icon - What the tile does, where it is not a server.
 * @param logo - Where the server's logo is, or nothing where it has none or has not said.
 * @param backdrop - Where the picture behind the server's sign-in screen is, drawn blurred and
 *   darkened behind the tile until the remote is on it, or nothing.
 * @param isAvailable - Whether it answered on the network just now.
 * @param isDisabled - Whether it can be chosen at the moment.
 * @param hasPreferredFocus - Whether the remote starts here.
 * @param onPress - Told when it is chosen.
 */
const ServerCard = ({
  name,
  address,
  icon,
  logo = null,
  backdrop = null,
  isAvailable = false,
  isDisabled = false,
  hasPreferredFocus = false,
  onPress,
}: ServerCardProps) => {
  const [missing, setMissing] = useState<ReadonlySet<string>>(() => new Set());
  const isMissing = (picture: string) => () => {
    setMissing((was) => new Set(was).add(picture));
  };

  return (
    <Focusable
      label={address === null ? name : `${name}, ${address}`}
      scale={1.06}
      shadow={{ height: TILE.height, cornerRadius: tokens.radii.xxl }}
      isRinged={false}
      isDisabled={isDisabled}
      hasPreferredFocus={hasPreferredFocus}
      onPress={onPress}
    >
      {(isFocused) => {
        const ink = isFocused ? tokens.colours.onWhite : tokens.colours.text;
        const quiet = isFocused ? tokens.colours.onWhite : tokens.colours.muted;

        return (
          <View style={[styles.tile, TILE, isFocused && styles.focused]}>
            {isFocused || backdrop === null || missing.has(backdrop) ? null : (
              <View
                testID="backdrop"
                style={styles.backdrop}
                pointerEvents="none"
                accessibilityElementsHidden
                importantForAccessibility="no-hide-descendants"
              >
                <Image
                  source={{ uri: backdrop }}
                  style={styles.picture}
                  contentFit="cover"
                  blurRadius={30}
                  onError={isMissing(backdrop)}
                />
                <View style={styles.dims} />
              </View>
            )}
            <View style={[styles.badge, isFocused && styles.badgeFocused]}>
              {icon === undefined ? (
                logo === null || missing.has(logo) ? (
                  <LayersMark
                    width={MARK.width}
                    height={MARK.height}
                    ink={ink}
                    label={t("common.valence")}
                  />
                ) : (
                  <Image
                    source={{ uri: logo }}
                    style={styles.logo}
                    contentFit="contain"
                    accessibilityLabel={t("common.logoOfName", {
                      name,
                    })}
                    onError={isMissing(logo)}
                  />
                )
              ) : (
                <Icon of={icon} size={52} colour={ink} />
              )}
            </View>

            <View style={styles.words}>
              <Text numberOfLines={1} style={[styles.name, { color: ink }]}>
                {name}
              </Text>

              {address === null && !isAvailable ? null : (
                <View style={styles.detail}>
                  {isAvailable ? <View style={styles.dot} /> : null}
                  <Text numberOfLines={1} style={[styles.address, { color: quiet }]}>
                    {address ?? t("common.available")}
                  </Text>
                </View>
              )}
            </View>
          </View>
        );
      }}
    </Focusable>
  );
};

ServerCard.displayName = "ServerCard";

const styles = StyleSheet.create({
  tile: {
    alignItems: "center",
    justifyContent: "center",
    gap: tokens.space.md,
    padding: tokens.space.md,
    borderRadius: tokens.radii.xxl,
    overflow: "hidden",
    backgroundColor: "rgba(255,255,255,0.07)",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.08)",
  },
  focused: { backgroundColor: "#ffffff", borderColor: "#ffffff" },
  backdrop: { ...StyleSheet.absoluteFill, backgroundColor: "#000000" },
  picture: { position: "absolute", top: -24, right: -24, bottom: -24, left: -24, opacity: 0.55 },
  dims: { ...StyleSheet.absoluteFill, backgroundColor: "rgba(0, 0, 0, 0.4)" },
  badge: {
    width: BADGE,
    height: BADGE,
    borderRadius: BADGE / 2,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "rgba(255,255,255,0.1)",
  },
  badgeFocused: { backgroundColor: "rgba(0,0,0,0.07)" },
  logo: { width: LOGO, height: LOGO },
  words: { alignItems: "center", gap: 6, alignSelf: "stretch" },
  name: {
    fontFamily: FONT_FAMILIES.sans,
    fontSize: tokens.type.body,
    lineHeight: lineFor(tokens.type.body),
    fontWeight: "700",
  },
  detail: { flexDirection: "row", alignItems: "center", gap: tokens.space.xs },
  dot: { width: 12, height: 12, borderRadius: 6, backgroundColor: tokens.colours.success },
  address: {
    fontFamily: FONT_FAMILIES.sans,
    fontSize: tokens.type.small - 2,
    lineHeight: lineFor(tokens.type.small - 2),
  },
});

export { ServerCard };
