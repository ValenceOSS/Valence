import { useMemo, useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import { artworkUrl } from "@ValenceClient/library/artworkUrl";
import { whereItFalls } from "@ValenceClient/library/whereItFalls";
import { Artwork } from "@ValenceTv/components/Artwork/Artwork";
import { CardRing } from "@ValenceTv/components/CardRing/CardRing";
import { Focusable } from "@ValenceTv/components/Focusable/Focusable";
import { ProgressLine } from "@ValenceTv/components/ProgressLine/ProgressLine";
import { lineOnAndroid } from "@ValenceTv/theme/lineOnAndroid";
import { tokens } from "@ValenceTv/theme/tokens";
import { CornerPill } from "@ValenceTv/components/CornerPill/CornerPill";
import { cardSizes } from "@ValenceTv/components/MediaCard/cardSizes";
import { inkFor } from "@ValenceClient/library/inkFor";
import { useOriginOf } from "@ValenceClient/linking/useOriginOf";
import { LETTER_INKS } from "@ValenceNative/library/LETTER_INKS";
import type { MediaSummary } from "@ValenceContracts/schemas/Library";
import type {
  MediaCardProps,
  MediaCardShape,
} from "@ValenceTv/components/MediaCard/MediaCard.types";
import { t } from "@ValenceI18n/t";
import { Shade } from "@ValenceTv/components/Shade/Shade";
import { GrowsWhenLeftAlone } from "@ValenceTv/components/MediaCard/components/GrowsWhenLeftAlone/GrowsWhenLeftAlone";
import { FONT_FAMILIES } from "@ValenceNative/theme/FONT_FAMILIES";

/**
 * Which of a title's pictures suits a card of this shape, falling back to the other where it has
 * only one, narrowed to the card's size: a wide card is about 420 wide and a poster about 260.
 *
 * @param media - The title.
 * @param shape - The card's shape.
 * @param isOfTitle - Whether the picture chosen for its programme as a whole is wanted rather than
 *   an episode's own.
 * @returns Where the picture is served, or nothing where it has neither.
 */
const pictureFor = (
  media: MediaSummary,
  shape: MediaCardShape,
  isOfTitle: boolean,
): string | null => {
  const [first, second] =
    shape === "wide" ? (["backdrop", "poster"] as const) : (["poster", "backdrop"] as const);
  const has = { backdrop: media.hasBackdrop, poster: media.hasPoster };
  const options = { isOfTitle, size: shape === "wide" ? ("medium" as const) : ("small" as const) };

  if (has[first]) {
    return artworkUrl(media.id, first, options);
  }

  return has[second] ? artworkUrl(media.id, second, options) : null;
};

/**
 * One title on a shelf or in a grid: its picture with rounded corners and, on a wide card, its logo
 * lettered across the foot of it, lifted on a shadow when the remote is on it, with a line for how
 * far through it this viewer is. A title with no logo is named beneath while the remote is on it.
 *
 * A card standing for a programme is named for the programme rather than the episode it happens to
 * be, and an episode somebody is part-way through says which one it is. One standing for its
 * programme can be drawn with the programme's own picture rather than a still from the episode.
 *
 * Only the name beneath changes as the remote lands on it and leaves, so the picture is built once
 * and handed back unchanged each time, and landing on a card never draws its pictures again. A card
 * the remote rests on, with nothing pressed for five seconds, grows a little further, and settles
 * back as soon as anything is pressed.
 *
 * @param media - The title.
 * @param onPress - Told when it is chosen.
 * @param onHold - Told when select is held on it, for something else to do with it.
 * @param shape - Wide for backdrops, tall for posters.
 * @param watchedFraction - How far through it this viewer is, where they have started it.
 * @param unwatchedCount - For a programme, how many of its episodes are left to watch.
 * @param isEpisode - Whether it stands for the episode itself rather than its programme.
 * @param isOfProgramme - Whether it is drawn with its programme's own picture rather than the
 *   episode's.
 * @param hasPreferredFocus - Whether the remote starts here.
 * @param isUrgent - Whether its pictures are fetched ahead of others, as the first shelf's are.
 * @param width - How wide it is, where it is sized to fill a grid rather than drawn at its shape's own
 *   size; it keeps its shape's proportions.
 * @param onFocus - Told when the remote lands on it.
 * @param upTo - Where pressing up from it goes, where it should not be left to the television.
 */
const MediaCard = ({
  media,
  onPress,
  onHold,
  shape = "wide",
  watchedFraction,
  unwatchedCount,
  isEpisode = false,
  isOfProgramme = false,
  hasPreferredFocus = false,
  isUrgent = false,
  width,
  onFocus,
  upTo,
}: MediaCardProps) => {
  const size = useMemo(() => {
    const natural = cardSizes[shape];

    return width === undefined
      ? natural
      : { width, height: Math.round((width * natural.height) / natural.width) };
  }, [shape, width]);
  const name = media.seriesTitle ?? media.title;
  const [hasNoLogo, setHasNoLogo] = useState(false);
  const isLettered = shape === "wide" && media.hasLogo && !hasNoLogo;
  const origin = useOriginOf()(media.libraryId);

  const picture = useMemo(
    () => (
      <View style={[styles.picture, size]}>
        <Artwork
          path={pictureFor(media, shape, isOfProgramme)}
          isUrgent={isUrgent}
          style={StyleSheet.absoluteFill}
        />

        {isLettered ? (
          <>
            <Shade
              colors={["rgba(0,0,0,0)", "rgba(0,0,0,0.55)"]}
              start={{ x: 0.5, y: 0.45 }}
              end={{ x: 0.5, y: 1 }}
              flat="rgba(0,0,0,0.25)"
              style={StyleSheet.absoluteFill}
            />
            <Artwork
              path={artworkUrl(media.id, "logo", { size: "medium" })}
              fit="contain"
              anchor="left"
              isUrgent={isUrgent}
              style={styles.logo}
              onMissing={() => {
                setHasNoLogo(true);
              }}
            />
          </>
        ) : null}

        {origin === null ? null : (
          <View
            style={[styles.origin, { backgroundColor: origin.colour }]}
            accessible
            accessibilityLabel={origin.label}
          >
            <Text style={[styles.originWords, { color: LETTER_INKS[inkFor(origin.colour)] }]}>
              {origin.initial}
            </Text>
          </View>
        )}

        {unwatchedCount === undefined || unwatchedCount <= 0 ? null : (
          <CornerPill
            word={unwatchedCount > 99 ? "99+" : unwatchedCount.toString()}
            label={t("common.countEpisodesLeft", { count: unwatchedCount })}
          />
        )}
      </View>
    ),
    [media, shape, size, isLettered, isUrgent, unwatchedCount, origin, isOfProgramme],
  );

  return (
    <Focusable
      label={origin === null ? name : `${name}, ${origin.label}`}
      shadow={{ height: size.height, cornerRadius: tokens.radii.xl }}
      isRinged={false}
      hasPreferredFocus={hasPreferredFocus}
      {...(upTo === undefined || upTo === null ? {} : { nextFocusUp: upTo })}
      scale={1.1}
      onPress={() => {
        onPress(media);
      }}
      {...(onHold === undefined
        ? {}
        : {
            onHold: () => {
              onHold(media);
            },
          })}
      onFocus={() => {
        onFocus?.(media);
      }}
    >
      {(isFocused) => (
        <GrowsWhenLeftAlone isFocused={isFocused}>
          <View style={{ width: size.width }}>
            {picture}

            {watchedFraction === undefined ? null : (
              <ProgressLine fraction={watchedFraction} isBelow />
            )}

            {isLettered ? null : (
              <Text
                numberOfLines={1}
                style={[styles.name, !isFocused && !isEpisode && styles.hidden]}
              >
                {name}
              </Text>
            )}

            {isEpisode && !isLettered && typeof media.seriesTitle === "string" ? (
              <Text numberOfLines={1} style={styles.detail}>
                {whereItFalls(media)}
              </Text>
            ) : null}
          </View>

          <CardRing isShown={isFocused} height={size.height} cornerRadius={tokens.radii.xl} />
        </GrowsWhenLeftAlone>
      )}
    </Focusable>
  );
};

MediaCard.displayName = "MediaCard";

const styles = StyleSheet.create({
  picture: {
    borderRadius: tokens.radii.xl,
    overflow: "hidden",
    backgroundColor: tokens.colours.raised,
  },
  name: {
    fontFamily: FONT_FAMILIES.sans,
    marginTop: tokens.space.xs,
    color: tokens.colours.text,
    fontSize: tokens.type.small,
    ...lineOnAndroid(tokens.type.small),
    fontWeight: "600",
  },
  logo: {
    position: "absolute",
    left: tokens.space.md,
    bottom: tokens.space.md,
    width: "55%",
    height: "34%",
    backgroundColor: "transparent",
  },
  hidden: { opacity: 0 },
  origin: {
    position: "absolute",
    top: tokens.space.sm,
    left: tokens.space.sm,
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: "center",
    justifyContent: "center",
  },
  originWords: {
    fontFamily: FONT_FAMILIES.sans,
    fontSize: tokens.type.small - 2,
    ...lineOnAndroid(tokens.type.small - 2),
    fontWeight: "700",
  },
  detail: {
    fontFamily: FONT_FAMILIES.sans,
    color: tokens.colours.muted,
    fontSize: tokens.type.small - 2,
    ...lineOnAndroid(tokens.type.small - 2),
  },
});

export { MediaCard };
