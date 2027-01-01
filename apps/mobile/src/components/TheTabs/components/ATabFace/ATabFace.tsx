import { useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import { APicture } from "@ValenceMobile/components/APicture/APicture";
import { FONTS } from "@ValenceNative/theme/FONTS";
import { useTheColours } from "@ValenceMobile/theme/useTheColours";
import { DRAWN_LARGER } from "@ValenceMobile/platform/DRAWN_LARGER";
import type { ATabFaceProps } from "@ValenceMobile/components/TheTabs/components/ATabFace/ATabFace.types";
import { backdropOfAFace } from "@ValenceMobile/components/AFace/backdropOfAFace";
import { ACarried } from "@ValenceMobile/components/ACarried/ACarried";
import { faceTag } from "@ValenceMobile/carrying/faceTag";

const SIDE = 24;

const RING = 2;

const styles = StyleSheet.create({
  face: { alignItems: "center", justifyContent: "center", overflow: "hidden" },
  initial: { includeFontPadding: false, color: "#ffffff", fontFamily: FONTS.sans.bold },
  ring: { position: "absolute" },
});

/**
 * The viewer's face in place of a tab's icon, ringed while that tab is showing. It takes the same
 * room as an icon, the ring drawn around it rather than beside it, so its label lines up with
 * theirs.
 *
 * @param face - Their picture, or the initial and colour to draw instead.
 * @param isShowing - Whether the tab is the one showing.
 * @param isCarried - Whether the face is carried here from the screen somebody signed in on.
 * @param side - How large to draw it, where what holds it decides, as the glass bar does, rather
 *   than an icon's size, a step larger on a tablet.
 */
const ATabFace = ({
  face,
  isShowing,
  isCarried = false,
  side = SIDE * DRAWN_LARGER,
}: ATabFaceProps) => {
  const colours = useTheColours();
  const [isMissing, setIsMissing] = useState(false);
  const ring = (RING * side) / SIDE;

  if (isCarried && face.id !== undefined) {
    return (
      <ACarried
        tag={faceTag(face.id)}
        draws={() => <ATabFace face={face} isShowing={isShowing} side={side} />}
      />
    );
  }

  return (
    <View style={{ height: side, width: side }}>
      <View
        style={[
          styles.ring,
          {
            borderColor: isShowing ? colours.accent : "transparent",
            borderRadius: side / 2 + ring * 2,
            borderWidth: ring,
            bottom: -ring * 2,
            left: -ring * 2,
            right: -ring * 2,
            top: -ring * 2,
          },
        ]}
        pointerEvents="none"
      />
      <View
        style={[
          styles.face,
          {
            borderRadius: side / 2,
            height: side,
            width: side,
            backgroundColor: backdropOfAFace(
              face.backdrop,
              face.picture !== null && !isMissing,
              colours.text,
            ),
          },
        ]}
      >
        {face.picture === null || isMissing ? (
          <Text style={[styles.initial, { fontSize: side / 2 }]}>{face.initial}</Text>
        ) : (
          <APicture
            picture={face.picture}
            onMissing={() => {
              setIsMissing(true);
            }}
          />
        )}
      </View>
    </View>
  );
};

ATabFace.displayName = "ATabFace";

export { ATabFace };
