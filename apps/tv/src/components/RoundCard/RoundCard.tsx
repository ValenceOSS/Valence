import { useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import { artworkUrl } from "@ValenceClient/library/artworkUrl";
import { Artwork } from "@ValenceTv/components/Artwork/Artwork";
import { Focusable } from "@ValenceTv/components/Focusable/Focusable";
import { Shade } from "@ValenceTv/components/Shade/Shade";
import { ROUND_CARD_SIZE } from "@ValenceTv/components/RoundCard/ROUND_CARD_SIZE";
import { lineOnAndroid } from "@ValenceTv/theme/lineOnAndroid";
import { tokens } from "@ValenceTv/theme/tokens";
import { FONT_FAMILIES } from "@ValenceNative/theme/FONT_FAMILIES";
import type { RoundCardProps } from "@ValenceTv/components/RoundCard/RoundCard.types";

/**
 * A programme as a large round picture with its logo across the lower part, the way a child's front
 * page leads with the programmes they already know: found by their look before their name can be
 * read. Where there is no logo, or it cannot be read, the name is written in its place.
 *
 * @param media - An episode standing for its programme.
 * @param onPress - Told it was chosen.
 * @param onFocus - Told when the remote lands on it.
 * @param isUrgent - Whether its pictures are fetched ahead of the others'.
 * @param upTo - Where pressing up from it goes.
 */
const RoundCard = ({ media, onPress, onFocus, isUrgent = false, upTo }: RoundCardProps) => {
  const name = media.seriesTitle ?? media.title;
  const [hasNoLogo, setHasNoLogo] = useState(false);
  const isLettered = media.hasLogo && !hasNoLogo;
  const picture = media.hasBackdrop
    ? artworkUrl(media.id, "backdrop", { isOfTitle: true, size: "medium" })
    : media.hasPoster
      ? artworkUrl(media.id, "poster", { size: "medium" })
      : null;

  return (
    <Focusable
      label={name}
      shadow={{ height: ROUND_CARD_SIZE, cornerRadius: ROUND_CARD_SIZE / 2 }}
      {...(upTo === undefined || upTo === null ? {} : { nextFocusUp: upTo })}
      scale={1.1}
      onFocus={() => {
        onFocus?.(media);
      }}
      onPress={() => {
        onPress(media);
      }}
    >
      <View style={styles.circle}>
        <Artwork path={picture} isUrgent={isUrgent} style={StyleSheet.absoluteFill} />

        <Shade
          colors={["rgba(0,0,0,0)", "rgba(0,0,0,0.6)"]}
          start={{ x: 0.5, y: 0.4 }}
          end={{ x: 0.5, y: 1 }}
          flat="rgba(0,0,0,0.28)"
          style={StyleSheet.absoluteFill}
        />

        {isLettered ? (
          <Artwork
            path={artworkUrl(media.id, "logo", { size: "medium" })}
            fit="contain"
            isUrgent={isUrgent}
            style={styles.logo}
            onMissing={() => {
              setHasNoLogo(true);
            }}
          />
        ) : (
          <Text numberOfLines={2} style={styles.name}>
            {name}
          </Text>
        )}
      </View>
    </Focusable>
  );
};

RoundCard.displayName = "RoundCard";

const styles = StyleSheet.create({
  circle: {
    width: ROUND_CARD_SIZE,
    height: ROUND_CARD_SIZE,
    borderRadius: ROUND_CARD_SIZE / 2,
    overflow: "hidden",
    backgroundColor: tokens.colours.raised,
  },
  logo: {
    position: "absolute",
    left: "18%",
    bottom: "14%",
    width: "64%",
    height: "28%",
    backgroundColor: "transparent",
  },
  name: {
    position: "absolute",
    left: "14%",
    right: "14%",
    bottom: "16%",
    fontFamily: FONT_FAMILIES.sans,
    color: tokens.colours.text,
    fontSize: tokens.type.body,
    ...lineOnAndroid(tokens.type.body),
    fontWeight: "700",
    textAlign: "center",
  },
});

export { RoundCard };
