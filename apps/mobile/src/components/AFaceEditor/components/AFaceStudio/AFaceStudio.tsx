import { useState } from "react";
import { StyleSheet, View } from "react-native";
import Animated, { FadeIn, FadeInLeft, FadeInRight, FadeOut } from "react-native-reanimated";
import { FACE_MODES } from "@ValenceClient/profiles/FACE_MODES";
import { AFace } from "@ValenceMobile/components/AFace/AFace";
import { AGlassRing } from "@ValenceMobile/components/AGlassRing/AGlassRing";
import { RING_WIDTH } from "@ValenceMobile/components/AGlassRing/RING_WIDTH";
import { AFramer } from "@ValenceMobile/components/AFramer/AFramer";
import { thePictureFor } from "@ValenceMobile/components/AFace/thePictureFor";
import { PICTURE_ASPECTS } from "@ValenceContracts/constants/PICTURE_ASPECTS";
import { ADrawnStudio } from "@ValenceMobile/components/AFaceEditor/components/ADrawnStudio/ADrawnStudio";
import { ALetterStudio } from "@ValenceMobile/components/AFaceEditor/components/ALetterStudio/ALetterStudio";
import { APhotoStudio } from "@ValenceMobile/components/AFaceEditor/components/APhotoStudio/APhotoStudio";
import { AFloatingCard } from "@ValenceMobile/components/AFloatingCard/AFloatingCard";
import { Button } from "@ValenceMobile/components/Button/Button";
import { SegmentedRow } from "@ValenceMobile/components/SegmentedRow/SegmentedRow";
import { Words } from "@ValenceMobile/components/Words/Words";
import { DRAWN_LARGER } from "@ValenceMobile/platform/DRAWN_LARGER";
import { usePrefersStillness } from "@ValenceNative/motion/usePrefersStillness";
import type {
  Avatar,
  PhotoFilter,
  PhotoFrame,
  ProfileColour,
} from "@ValenceContracts/schemas/ViewerProfile";
import { toneOfFilter } from "@ValenceContracts/functions/toneOfFilter";
import type { LetterFont } from "@ValenceContracts/schemas/LetterFont";
import { PLUS_JAKARTA_SANS_AS_STORED } from "@ValenceContracts/schemas/LetterFont";
import type { AFaceEditorProps } from "@ValenceMobile/components/AFaceEditor/AFaceEditor.types";
import { t } from "@ValenceI18n/t";

const PREVIEW = 180;

const UNFRAMED: PhotoFrame = { zoom: 1, x: 0, y: 0 };

const ABOVE = 21;

const HINT = 24;

const STAGE = ABOVE + PREVIEW + RING_WIDTH * 2 + HINT;

const BAND = 201;

const SWAPS_OVER = 240;

const LEAVES_OVER = 120;

const ROUND = 0.5;

const styles = StyleSheet.create({
  band: { height: BAND },
  choices: { bottom: 0, justifyContent: "center", left: 0, position: "absolute", right: 0, top: 0 },
  editor: { gap: 16 },
  face: { left: 0, position: "absolute", top: 0 },
  hint: { bottom: 0, left: 0, position: "absolute", right: 0 },
  stage: { alignItems: "center", height: STAGE, paddingTop: ABOVE },
});

type Mode = (typeof FACE_MODES)[number]["id"];

/**
 * The profile picture editor itself, in a card over the dimmed profile: which kind of face along the
 * top, the face itself in its ring of glass as it changes, and beneath it a band of the chosen kind's
 * choices that is the same height whichever kind is chosen, so the card does not jump. Changing kind
 * fades the new face in over the old inside the ring and brings its choices in from the side it was
 * picked on. It opens on the photo studio, as the web's does. Nothing is changed until Use this picture
 * is pressed.
 *
 * @param isOpen - Whether the editor is out.
 * @param profile - The profile whose picture is being changed, as it stands in the draft.
 * @param pickedAlready - A photo chosen here before and not sent yet, which it opens on.
 * @param onClose - Told to put the editor away without changing anything.
 * @param onUse - Told the picture chosen, its colour, and any file to send with it.
 */
const AFaceStudio = ({
  isOpen,
  profile,
  pickedAlready = null,
  onClose,
  onUse,
}: AFaceEditorProps) => {
  const start = profile.avatar;
  const isStill = usePrefersStillness();
  const [mode, setMode] = useState<Mode>("photo");
  const [turned, setTurned] = useState<"forward" | "back" | null>(null);
  const [colour, setColour] = useState<ProfileColour>(profile.colour);
  const [font, setFont] = useState<LetterFont>(
    start.kind === "initial" ? start.font : PLUS_JAKARTA_SANS_AS_STORED,
  );
  const [drawn, setDrawn] = useState(
    start.kind === "drawn"
      ? { style: start.style, seed: start.seed }
      : { style: "funEmoji" as const, seed: profile.id },
  );
  const [isOnColour, setIsOnColour] = useState(start.kind === "drawn" && start.isOnColour === true);
  const [colourTo, setColourTo] = useState(
    start.kind === "initial" ? (start.colourTo ?? null) : null,
  );
  const [picked, setPicked] = useState<{ uri: string; isVideo: boolean } | null>(
    pickedAlready === null ? null : { uri: pickedAlready, isVideo: false },
  );
  const [filter, setFilter] = useState<PhotoFilter>(
    start.kind === "photo" ? (start.filter ?? "original") : "original",
  );
  const [frame, setFrame] = useState<PhotoFrame>(
    start.kind === "photo" ? (start.frame ?? UNFRAMED) : UNFRAMED,
  );
  const hadPhoto = start.kind === "photo";

  const avatar: Avatar =
    mode === "initial"
      ? { kind: "initial", font, ...(colourTo === null ? {} : { colourTo }) }
      : mode === "drawn"
        ? {
            kind: "drawn",
            style: drawn.style,
            seed: drawn.seed,
            ...(isOnColour ? { isOnColour: true } : {}),
          }
        : {
            kind: "photo",
            isVideo: picked === null ? hadPhoto && start.isVideo : picked.isVideo,
            frame,
            hasFramedPicture: false,
            filter,
          };

  const canUse = mode !== "photo" || picked !== null || hadPhoto;
  const whole = thePictureFor({ ...profile, avatar });
  const framing =
    mode !== "photo" || picked?.isVideo === true || avatar.kind !== "photo" || avatar.isVideo
      ? null
      : (picked?.uri ?? (hadPhoto ? (whole?.uri ?? null) : null));

  const swaps = (arrives: typeof FadeIn | typeof FadeInLeft | typeof FadeInRight) =>
    isStill
      ? {}
      : {
          exiting: FadeOut.duration(LEAVES_OVER),
          ...(turned === null ? {} : { entering: arrives.duration(SWAPS_OVER) }),
        };

  return (
    <AFloatingCard
      isOpen={isOpen}
      title={t("screens.faceEditor.yourFace")}
      onClose={onClose}
      footer={
        <Button
          tone="bold"
          isWide
          isDisabled={!canUse}
          onPress={() => {
            onUse({ avatar, colour, file: mode === "photo" ? (picked?.uri ?? null) : null });
          }}
        >
          {t("screens.faceEditor.useThisFace")}
        </Button>
      }
    >
      <View style={styles.editor}>
        <SegmentedRow
          label={t("screens.faceEditor.kindOfFace")}
          items={FACE_MODES}
          value={mode}
          fills
          onSelect={(chosen) => {
            const from = FACE_MODES.findIndex((one) => one.id === mode);
            const to = FACE_MODES.findIndex((one) => one.id === chosen);

            if (from === to) {
              return;
            }

            setTurned(to > from ? "forward" : "back");
            setMode(FACE_MODES[to]?.id ?? "initial");
          }}
        />

        <View style={styles.stage}>
          <AGlassRing side={PREVIEW * DRAWN_LARGER}>
            <Animated.View key={mode} style={styles.face} {...swaps(FadeIn)}>
              {framing === null ? (
                <AFace
                  profile={{ ...profile, colour, avatar }}
                  picked={
                    mode === "photo" && picked !== null && !picked.isVideo ? picked.uri : null
                  }
                  side={PREVIEW * DRAWN_LARGER}
                  isBare
                />
              ) : (
                <AFramer
                  uri={framing}
                  frame={frame}
                  aspect={PICTURE_ASPECTS.face}
                  width={PREVIEW * DRAWN_LARGER}
                  roundness={ROUND}
                  tone={toneOfFilter(filter)}
                  onFrame={setFrame}
                />
              )}
            </Animated.View>
          </AGlassRing>
          {framing === null ? null : (
            <Animated.View style={styles.hint} {...swaps(FadeIn)}>
              <Words size="small" tone="muted" isCentred>
                {t("common.dragToMovePinchToZoom")}
              </Words>
            </Animated.View>
          )}
        </View>

        <View style={styles.band}>
          <Animated.View
            key={mode}
            style={styles.choices}
            {...swaps(turned === "back" ? FadeInLeft : FadeInRight)}
          >
            {mode === "initial" ? (
              <ALetterStudio
                name={profile.name}
                font={font}
                colour={colour}
                colourTo={colourTo}
                onFont={setFont}
                onColour={(chosen) => {
                  setColour(chosen);
                  setColourTo(null);
                }}
                onGradient={(from, to) => {
                  setColour(from);
                  setColourTo(to);
                }}
              />
            ) : mode === "drawn" ? (
              <ADrawnStudio
                style={drawn.style}
                seed={drawn.seed}
                colour={colour}
                isOnColour={isOnColour}
                onChange={setDrawn}
                onColour={(chosen) => {
                  setColour(chosen);
                  setColourTo(null);
                  setIsOnColour(true);
                }}
                onClear={() => {
                  setIsOnColour(false);
                }}
              />
            ) : (
              <APhotoStudio
                frame={frame}
                uri={framing}
                filter={filter}
                onPick={setPicked}
                onFrame={setFrame}
                onFilter={setFilter}
              />
            )}
          </Animated.View>
        </View>
      </View>
    </AFloatingCard>
  );
};

AFaceStudio.displayName = "AFaceStudio";

export { AFaceStudio };
