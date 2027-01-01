import { useMemo } from "react";
import { StyleSheet, Text, View } from "react-native";
import { isGoneFromTheLibrary } from "@ValenceContracts/functions/isGoneFromTheLibrary";
import { nameTheStanding } from "@ValenceClient/requests/nameTheStanding";
import { REQUEST_POSTER } from "@ValenceTv/components/RequestCard/REQUEST_POSTER";
import { Artwork } from "@ValenceTv/components/Artwork/Artwork";
import { Focusable } from "@ValenceTv/components/Focusable/Focusable";
import { ProgressLine } from "@ValenceTv/components/ProgressLine/ProgressLine";
import { partsOfDownload } from "@ValenceTv/requests/partsOfDownload";
import { OVER_THE_LIGHTS } from "@ValenceTv/theme/OVER_THE_LIGHTS";
import { lineOnAndroid } from "@ValenceTv/theme/lineOnAndroid";
import { tokens } from "@ValenceTv/theme/tokens";
import type { RequestCardProps } from "@ValenceTv/components/RequestCard/RequestCard.types";
import { t } from "@ValenceI18n/t";
import { FONT_FAMILIES } from "@ValenceNative/theme/FONT_FAMILIES";

const SHADOW_REACH = 12;

/**
 * Something that has been asked for, as a poster card: its poster, its name, and where it stands —
 * or, while it downloads, how far through it is, with a line along the foot of the poster filling
 * as it arrives.
 *
 * @param request - What was asked for.
 * @param going - How its download is going, while it downloads.
 * @param onPress - Told when it is chosen, to open its page.
 * @param onFocus - Told when the remote lands on it.
 * @param hasPreferredFocus - Whether the remote starts here.
 */
const RequestCard = ({
  request,
  going,
  onPress,
  onFocus,
  hasPreferredFocus = false,
}: RequestCardProps) => {
  const standing = nameTheStanding({
    status: request.state === "available" ? "library" : "requested",
    mediaId: request.mediaId,
    requestId: request.id,
    requestState: request.state,
    isGone: isGoneFromTheLibrary(request),
  });
  const where =
    going === null
      ? (standing?.label ?? "")
      : `${standing?.label ?? t("common.downloading")} · ${partsOfDownload(going).percent}`;

  const poster = useMemo(
    () => (
      <View style={[styles.poster, REQUEST_POSTER]}>
        <Artwork path={request.posterUrl} style={StyleSheet.absoluteFill} />
        {going === null ? null : <ProgressLine fraction={going.progress} />}
      </View>
    ),
    [request.posterUrl, going],
  );

  return (
    <Focusable
      label={`${request.title}, ${where}`}
      shadow={{ height: REQUEST_POSTER.height, cornerRadius: tokens.radii.lg, reach: SHADOW_REACH }}
      scale={1.08}
      onFocus={onFocus}
      hasPreferredFocus={hasPreferredFocus}
      onPress={() => {
        onPress(request);
      }}
    >
      <View style={{ width: REQUEST_POSTER.width }}>
        {poster}

        <Text numberOfLines={1} style={styles.title}>
          {request.title}
        </Text>
        <Text numberOfLines={1} style={styles.where}>
          {where}
        </Text>
      </View>
    </Focusable>
  );
};

RequestCard.displayName = "RequestCard";

const styles = StyleSheet.create({
  poster: {
    borderRadius: tokens.radii.lg,
    overflow: "hidden",
    backgroundColor: tokens.colours.raised,
  },
  title: {
    fontFamily: FONT_FAMILIES.sans,
    marginTop: tokens.space.sm,
    color: tokens.colours.text,
    fontSize: tokens.type.small,
    ...lineOnAndroid(tokens.type.small),
    fontWeight: "600",
  },
  where: {
    fontFamily: FONT_FAMILIES.sans,
    ...OVER_THE_LIGHTS,
    fontSize: tokens.type.small - 4,
    ...lineOnAndroid(tokens.type.small - 4),
  },
});

export { RequestCard };
