import { useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import { Image } from "expo-image";
import { Lock, LockOff, Stroller } from "@keyline-icons/react-native/fill";
import { profileInitial } from "@ValenceContracts/schemas/ViewerProfile";
import { facePaint } from "@ValenceClient/profiles/facePaint";
import { facePictureOf } from "@ValenceClient/profiles/facePictureOf";
import { drawingToShow } from "@ValenceClient/profiles/drawingToShow";
import { withAlpha } from "@ValenceCore/functions/withAlpha";
import { LETTER_INKS } from "@ValenceNative/library/LETTER_INKS";
import { faceMarkOf } from "@ValenceNative/pictures/faceMarkOf";
import { glassOf } from "@ValenceNative/pictures/glassOf";
import { ringAround } from "@ValenceNative/pictures/ringAround";
import { paintStyleOf } from "@ValenceNative/pictures/paintStyleOf";
import { onTheServer } from "@ValenceTv/platform/theServersOrigin";
import { signedHeaders } from "@ValenceTv/platform/theSessionToken";
import { pictureSource } from "@ValenceTv/platform/pictureSource";
import { lineOnAndroid } from "@ValenceTv/theme/lineOnAndroid";
import { tokens } from "@ValenceTv/theme/tokens";
import { FaceDrawing } from "@ValenceTv/components/Face/components/FaceDrawing/FaceDrawing";
import { Icon } from "@ValenceTv/components/Icon/Icon";
import { t } from "@ValenceI18n/t";
import type { FaceProps } from "@ValenceTv/components/Face/Face.types";
import { FONT_FAMILIES } from "@ValenceNative/theme/FONT_FAMILIES";

const BEHIND_A_PICTURE = 0.06;

const LARGEST_MARK = 80;

const GREY = "#808080";

/**
 * What a profile looks like — their photograph, their drawn face, the picture of their orb or
 * sketch, or their initial on their colour — in a round disc inside a ring of glass, as the phone
 * draws a face. The ring turns white while the remote is on it.
 *
 * A drawn face is read from the drawing itself, which needs nobody signed in, and drawn as a vector,
 * as the phone draws one, since the image loader cannot read the server's vectors and left those
 * faces empty. Until a picture has been read the face shows its colour and initial, and a picture
 * the server cannot produce leaves them there, as on the web. The letter is written in dark or light
 * ink by whichever reads on the colour, as the web writes it. Round chips at its bottom corners say
 * what it is, as the web and the phone draw them: a pram at the start for a kids’ profile, and where
 * PINs are shown, a lock at the end for one with a PIN, or a struck-through lock in gold for one that
 * needs a PIN before it can be chosen, whose face is drawn in grey.
 *
 * @param profile - Whose face to draw.
 * @param size - How wide it is, ring and all.
 * @param isFocused - Whether the remote is on it, which turns its ring white.
 * @param showsPin - Whether to mark whether it has a PIN, as the faces to choose between do.
 */
const Face = ({ profile, size, isFocused = false, showsPin = false }: FaceProps) => {
  const { avatar } = profile;
  const found = facePictureOf(profile);
  const isOnColour = avatar.kind === "drawn" && avatar.isOnColour === true;
  const uri =
    found === null
      ? null
      : onTheServer(
          avatar.kind === "drawn"
            ? drawingToShow(avatar.style, avatar.seed, isOnColour ? profile.colour : null)
            : found.path,
        );
  const [seen, setSeen] = useState<{ uri: string; state: "here" | "missing" } | null>(null);
  const state = seen?.uri === uri ? seen.state : null;
  const isShowing = uri !== null && state === "here";
  const colourTo = avatar.kind === "initial" ? avatar.colourTo : null;
  const { band, disc } = ringAround(size);
  const glass = glassOf(true);

  /**
   * Notes what became of the picture being read.
   *
   * @param now - Whether it was read or could not be.
   */
  const tell = (now: "here" | "missing") => {
    if (uri !== null) {
      setSeen({ uri, state: now });
    }
  };

  const face = (
    <View
      testID="face-ring"
      style={[
        styles.ring,
        {
          backgroundColor: isFocused ? tokens.colours.text : glass.band,
          borderColor: glass.edge,
          borderRadius: size / 2,
          height: size,
          padding: band,
          width: size,
        },
      ]}
    >
      <View
        style={[
          styles.face,
          { width: disc, height: disc, borderRadius: disc / 2 },
          isShowing
            ? {
                backgroundColor: isOnColour
                  ? profile.colour
                  : withAlpha(tokens.colours.text, BEHIND_A_PICTURE),
              }
            : paintStyleOf(profile.colour, colourTo),
        ]}
      >
        {isShowing ? null : (
          <Text
            style={[
              styles.initial,
              {
                fontFamily: FONT_FAMILIES.sans,
                fontSize: disc * 0.42,
                ...lineOnAndroid(disc * 0.42),
                color: LETTER_INKS[facePaint(profile.colour, colourTo).ink],
              },
            ]}
          >
            {profileInitial(profile.name)}
          </Text>
        )}

        {uri === null || found === null || state === "missing" ? null : found.isDrawn ? (
          <FaceDrawing
            uri={uri}
            onLoad={() => {
              tell("here");
            }}
            onMissing={() => {
              tell("missing");
            }}
          />
        ) : (
          <Image
            source={pictureSource(uri, signedHeaders())}
            style={[StyleSheet.absoluteFill, { borderRadius: disc / 2 }]}
            contentFit="cover"
            onLoad={() => {
              tell("here");
            }}
            onError={() => {
              tell("missing");
            }}
          />
        )}

        {showsPin && profile.needsAPin === true ? (
          <View pointerEvents="none" style={[StyleSheet.absoluteFill, styles.greyed]} />
        ) : null}
      </View>
    </View>
  );

  const pin = !showsPin
    ? null
    : profile.needsAPin === true
      ? {
          of: LockOff,
          colour: tokens.colours.warning,
          label: t("screens.profileFace.pinSetupRequired"),
        }
      : profile.hasPin === true
        ? { of: Lock, colour: tokens.colours.muted, label: t("screens.whoIsWatching.hasAPin") }
        : null;
  const marks = [
    ...(profile.isKids === true
      ? [
          {
            corner: "start" as const,
            of: Stroller,
            colour: tokens.colours.muted,
            label: t("screens.profileFace.kidsProfile"),
          },
        ]
      : []),
    ...(pin === null ? [] : [{ corner: "end" as const, ...pin }]),
  ];

  if (marks.length === 0) {
    return face;
  }

  return (
    <View style={{ width: size, height: size }}>
      {face}
      {marks.map((one) => {
        const { mark, glyph } = faceMarkOf(size, one.corner, LARGEST_MARK, true);

        return (
          <View
            key={one.corner}
            accessible
            accessibilityRole="image"
            accessibilityLabel={one.label}
            pointerEvents="none"
            style={[mark, styles.mark]}
          >
            <Icon of={one.of} size={glyph} colour={one.colour} />
          </View>
        );
      })}
    </View>
  );
};

Face.displayName = "Face";

const styles = StyleSheet.create({
  face: { alignItems: "center", justifyContent: "center", overflow: "hidden" },
  ring: { borderWidth: StyleSheet.hairlineWidth },
  initial: { fontFamily: FONT_FAMILIES.sans, fontWeight: "700" },
  mark: {
    backgroundColor: tokens.colours.raised,
    shadowColor: "#000000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3,
    shadowRadius: 6,
    elevation: 3,
  },
  greyed: { backgroundColor: GREY, mixBlendMode: "saturation" },
});

export { Face };
