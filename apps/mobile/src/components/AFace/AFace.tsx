import { useState } from "react";
import { Animated, StyleSheet, Text, View } from "react-native";
import { profileAvatarUrl, profileInitial } from "@ValenceContracts/schemas/ViewerProfile";
import { PICTURES_SEEN } from "@ValenceMobile/platform/PICTURES_SEEN";
import { thePictureFor } from "@ValenceMobile/components/AFace/thePictureFor";
import { drawingToShow } from "@ValenceClient/profiles/drawingToShow";
import { useSettledValue } from "@ValenceClient/profiles/useSettledValue";
import { APicture } from "@ValenceMobile/components/APicture/APicture";
import { AMovingFace } from "@ValenceMobile/components/AMovingFace/AMovingFace";
import { onThisServer } from "@ValenceMobile/platform/onThisServer";
import { Words } from "@ValenceMobile/components/Words/Words";
import { facePaint } from "@ValenceClient/profiles/facePaint";
import { paintStyleOf } from "@ValenceNative/pictures/paintStyleOf";
import { LETTER_INKS } from "@ValenceNative/library/LETTER_INKS";
import { LETTER_FACES } from "@ValenceMobile/theme/LETTER_FACES";
import type { ViewStyle } from "react-native";
import type { PhotoFrame } from "@ValenceContracts/schemas/ViewerProfile";
import { placedPicture } from "@ValenceCore/pictures/placedPicture";
import { toneOfFilter } from "@ValenceContracts/functions/toneOfFilter";
import { ATonedPicture } from "@ValenceMobile/components/ATonedPicture/ATonedPicture";
import { PICTURE_ASPECTS } from "@ValenceContracts/constants/PICTURE_ASPECTS";
import { t } from "@ValenceI18n/t";
import type { AFaceProps } from "@ValenceMobile/components/AFace/AFace.types";
import { wallFaceSide } from "@ValenceMobile/components/AFace/wallFaceSide";
import { useHowLargeToDraw } from "@ValenceMobile/hooks/useHowLargeToDraw";
import { backdropOfAFace } from "@ValenceMobile/components/AFace/backdropOfAFace";
import { useTheColours } from "@ValenceMobile/theme/useTheColours";
import { AGlassRing } from "@ValenceMobile/components/AGlassRing/AGlassRing";
import { ringAround } from "@ValenceNative/pictures/ringAround";
import { PLUS_JAKARTA_SANS_AS_STORED } from "@ValenceContracts/schemas/LetterFont";
import { AFaceMarks } from "@ValenceMobile/components/AFaceMarks/AFaceMarks";
import { ACarried } from "@ValenceMobile/components/ACarried/ACarried";
import { faceTag } from "@ValenceMobile/carrying/faceTag";

const LARGE_SIDE = 136;

const SMALL_SIDE = 60;

const LETTER_SHARE = 0.4;

const SETTLES_AFTER = 250;

const GREY = "#808080";

const styles = StyleSheet.create({
  face: { alignItems: "center", gap: 8 },
  picture: { bottom: 0, left: 0, position: "absolute", right: 0, top: 0 },
  marked: { position: "relative" },
  greyed: {
    bottom: 0,
    left: 0,
    position: "absolute",
    right: 0,
    top: 0,
    backgroundColor: GREY,
    mixBlendMode: "saturation",
  },
  tile: {
    alignItems: "center",
    justifyContent: "center",
    overflow: "hidden",
  },
});

/**
 * Where a photograph is drawn in its tile so the tile shows the part its frame chose, once the
 * photograph's size is known; until then, or where there is no frame to follow, it fills the tile
 * from its middle.
 *
 * @param frame - Where it sits, or nothing to fill the tile.
 * @param size - How large the photograph is, once it has loaded.
 * @param side - How wide the tile is.
 * @returns How to place it.
 */
const placedIn = (
  frame: PhotoFrame | null,
  size: { width: number; height: number } | null,
  side: number,
): ViewStyle => {
  if (frame === null || size === null) {
    return styles.picture;
  }

  const at = placedPicture(size, PICTURE_ASPECTS.face, frame);

  return {
    left: at.left * side,
    top: at.top * side,
    width: at.width * side,
    height: at.height * side,
    position: "absolute",
  };
};

/**
 * Draws what somebody looks like on the way in — their picture where they have one, and the first
 * letter of their name where they have not — as a circle in a ring of glass, the ring drawn inside
 * the size asked for so a face takes the same room with it as without.
 *
 * A picture the server cannot produce falls back to the initial, the same way the browser client
 * does and for the same reason: a face says it has one whenever a filename is stored against it,
 * and the file behind that name can be gone. Until a picture has been read the tile shows its
 * colour and initial rather than nothing, and what became of each picture is remembered while the
 * app is open, so a wall drawn again neither waits on one it has shown nor asks again for one that
 * was not there.
 *
 * The initial is drawn in the letter the profile chose, on its colour or its gradient, in dark or
 * light ink by whichever reads there rather than by the theme, as the web draws it. A drawn face on
 * a colour is read clear with the colour painted behind it, so a colour being chosen shows at once.
 * A photograph sits in its tile the way its owner framed it. A kids’ profile carries a pram in its
 * tile's bottom start corner and, on a screen where a profile is chosen, a lock in the end corner
 * says it has a PIN, or a struck-through one that it needs one, as the web marks them; the marks
 * move with the tile. A face that needs a PIN before it can be chosen is drawn in grey at full
 * strength, by a grey laid over it that takes the colour out of whatever is beneath.
 *
 * @param profile - Whose face to draw.
 * @param picked - A photograph chosen on this phone and not yet sent, to show in its place.
 * @param isLarge - Whether it is the one face on the screen, drawn larger and without its name, for
 *   a screen that names them itself.
 * @param isSmall - Whether it is an avatar beside somebody's name, drawn small and without the
 *   name.
 * @param side - How wide to draw it, where neither of those sizes fits, without its name. Each of
 *   those sizes is larger on a tablet, a face with its name most of all, as its name is; one asked
 *   for is drawn as asked.
 * @param isCarried - Whether its picture is carried to the same face on the next screen, and in
 *   from the same face on the screen before, its marks fading in on the way where it has them and
 *   that face had not.
 * @param nameMotion - A movement for its name, for a face whose name comes in as it lands rather
 *   than waiting in its place while the picture flies there.
 * @param isUnmarked - Whether to leave off its marks, for a holder that clips the face and draws
 *   them itself outside it.
 * @param showsPin - Whether to mark its PIN and draw it in grey while it needs one, for a screen
 *   where a profile is chosen.
 * @param isBare - Whether to leave off its ring, for a holder that draws its own around it or shows
 *   the face being framed.
 */
const AFace = ({
  profile,
  picked = null,
  isLarge = false,
  isSmall = false,
  side: sideAsked,
  isCarried = false,
  nameMotion,
  isUnmarked = false,
  showsPin = false,
  isBare = false,
}: AFaceProps) => {
  const colours = useTheColours();
  const larger = useHowLargeToDraw();
  const [told, setTold] = useState<{ uri: string; seen: "here" | "missing" } | null>(null);
  const [measured, setMeasured] = useState<{
    uri: string;
    size: { width: number; height: number };
  } | null>(null);
  const { avatar } = profile;
  const isOnColour = avatar.kind === "drawn" && avatar.isOnColour === true;
  const settledColour = useSettledValue(profile.colour, SETTLES_AFTER);
  const ink = facePaint(profile.colour, avatar.kind === "initial" ? avatar.colourTo : null).ink;
  const found =
    picked === null && avatar.kind === "drawn"
      ? {
          uri: onThisServer(
            drawingToShow(avatar.style, avatar.seed, isOnColour ? settledColour : null),
          ),
          isDrawn: true,
        }
      : thePictureFor(profile, picked);
  const seen =
    found === null ? undefined : told?.uri === found.uri ? told.seen : PICTURES_SEEN.get(found.uri);
  const picture = found === null || seen === "missing" ? null : found;
  const isShowing = picture !== null && seen === "here";

  /**
   * Remembers what became of a picture, here and for every face drawn after, so one that could not
   * be read is not asked for again each time a screen of faces is drawn.
   *
   * @param uri - The picture.
   * @param now - Whether it was read or could not be.
   */
  const tell = (uri: string, now: "here" | "missing") => {
    PICTURES_SEEN.set(uri, now);
    setTold((was) => (was?.uri === uri && was.seen === now ? was : { uri, seen: now }));
  };

  /**
   * Notes that a picture arrived, and how large it is where that is known, so it can be placed in
   * its frame.
   *
   * @param uri - The picture.
   * @param size - How large it is, where that was told.
   */
  const loaded = (uri: string, size: { width: number; height: number } | undefined) => {
    tell(uri, "here");

    if (size !== undefined && size.width > 0 && size.height > 0) {
      setMeasured({ uri, size });
    }
  };
  const side =
    sideAsked ??
    (isLarge ? LARGE_SIDE * larger : isSmall ? SMALL_SIDE * larger : wallFaceSide(larger));
  const ring = ringAround(side);
  const band = isBare ? 0 : ring.band;
  const disc = isBare ? side : ring.disc;
  const isWaiting = showsPin && profile.needsAPin === true;
  const localTone =
    profile.avatar.kind === "photo" && (picked !== null || !profile.avatar.hasFramedPicture)
      ? toneOfFilter(profile.avatar.filter)
      : null;
  const isMarked =
    !isUnmarked &&
    (profile.isKids === true ||
      (showsPin && (profile.needsAPin === true || profile.hasPin === true)));

  /**
   * Draws the face's tile.
   *
   * @returns The tile.
   */
  const tile = () => (
    <View
      style={[
        styles.tile,
        isShowing
          ? {
              backgroundColor: isOnColour
                ? profile.colour
                : backdropOfAFace(profile.colour, true, colours.text),
            }
          : paintStyleOf(profile.colour, avatar.kind === "initial" ? avatar.colourTo : null),
        {
          borderRadius: disc / 2,
          height: disc,
          width: disc,
        },
      ]}
    >
      {profile.avatar.kind === "photo" && profile.avatar.isVideo && picked === null ? (
        <View style={styles.picture}>
          <AMovingFace uri={onThisServer(profileAvatarUrl(profile))} />
        </View>
      ) : null}

      {isShowing ? null : (
        <Text
          style={[
            {
              fontSize: Math.round(disc * LETTER_SHARE),
              color: LETTER_INKS[ink],
              fontFamily:
                LETTER_FACES[
                  profile.avatar.kind === "initial"
                    ? profile.avatar.font
                    : PLUS_JAKARTA_SANS_AS_STORED
                ],
            },
          ]}
        >
          {profileInitial(profile.name)}
        </Text>
      )}

      {picture === null ? null : (
        <View style={styles.picture}>
          <View
            style={[
              placedIn(
                profile.avatar.kind !== "photo" ||
                  (picked === null && profile.avatar.hasFramedPicture)
                  ? null
                  : profile.avatar.frame,
                measured?.uri === picture.uri ? measured.size : null,
                disc,
              ),
            ]}
          >
            {localTone === null ? (
              <APicture
                picture={picture}
                onLoad={(size) => {
                  loaded(picture.uri, size);
                }}
                onMissing={() => {
                  tell(picture.uri, "missing");
                }}
              />
            ) : (
              <ATonedPicture
                uri={picture.uri}
                tone={localTone}
                style={styles.picture}
                onLoad={(size) => {
                  loaded(picture.uri, size);
                }}
                onMissing={() => {
                  tell(picture.uri, "missing");
                }}
              />
            )}
          </View>
        </View>
      )}

      {isWaiting ? <View pointerEvents="none" style={styles.greyed} /> : null}
    </View>
  );

  const ringed = isBare ? (
    tile()
  ) : (
    <AGlassRing side={disc} band={band}>
      {tile()}
    </AGlassRing>
  );

  const drawn = isMarked ? (
    <View style={[styles.marked, { height: side, width: side }]}>
      {ringed}
      <AFaceMarks profile={profile} side={side} showsPin={showsPin} />
    </View>
  ) : (
    ringed
  );

  return (
    <View style={[styles.face, { width: side }]}>
      {isCarried ? (
        <ACarried
          tag={faceTag(profile.id)}
          draws={() => (
            <AFace
              profile={profile}
              picked={picked}
              side={side}
              isUnmarked={isUnmarked}
              showsPin={showsPin}
              isBare={isBare}
            />
          )}
          adds={
            isMarked && showsPin
              ? (flying) => <AFaceMarks profile={profile} side={flying} showsPin={showsPin} />
              : null
          }
        >
          {drawn}
        </ACarried>
      ) : (
        <View>{drawn}</View>
      )}

      {isLarge || isSmall || sideAsked !== undefined ? null : (
        <Animated.View style={nameMotion}>
          <Words tone="muted" size={larger === 1 ? "body" : "lead"} lines={1}>
            {profile.name}
          </Words>
        </Animated.View>
      )}

      {profile.needsAPin === true && !isLarge && !isSmall && sideAsked === undefined ? (
        <Animated.View style={nameMotion}>
          <Words size="small" tone="muted" lines={1}>
            {t("screens.profileFace.pinSetupRequired")}
          </Words>
        </Animated.View>
      ) : null}
    </View>
  );
};

AFace.displayName = "AFace";

export { AFace };
