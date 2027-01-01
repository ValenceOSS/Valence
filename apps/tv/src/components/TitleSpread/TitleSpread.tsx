import { Children, useRef, useState } from "react";
import { Platform, ScrollView, StyleSheet, Text, View } from "react-native";
import { useTheScreen } from "@ValenceTv/platform/useTheScreen";
import { useKeepsStill } from "@ValenceTv/platform/useKeepsStill";
import { Artwork } from "@ValenceTv/components/Artwork/Artwork";
import { Badges } from "@ValenceTv/components/Badges/Badges";
import { GenreChips } from "@ValenceTv/components/GenreChips/GenreChips";
import { EdgeFade } from "@ValenceTv/components/EdgeFade/EdgeFade";
import { FadeIn } from "@ValenceTv/components/FadeIn/FadeIn";
import { PreviewBackdrop } from "@ValenceTv/components/PreviewBackdrop/PreviewBackdrop";
import { TitleLockup } from "@ValenceTv/components/TitleLockup/TitleLockup";
import { lineOnAndroid } from "@ValenceTv/theme/lineOnAndroid";
import { roomAtTheEdge } from "@ValenceTv/theme/roomAtTheEdge";
import { tokens } from "@ValenceTv/theme/tokens";
import type { TitleSpreadProps } from "@ValenceTv/components/TitleSpread/TitleSpread.types";
import { FocusGuide } from "@ValenceTv/components/FocusGuide/FocusGuide";
import { FONT_FAMILIES } from "@ValenceNative/theme/FONT_FAMILIES";

const COLUMN = 760;

const PICTURE_SHARE = 0.68;

const PICTURE_HEIGHT_SHARE = 0.78;

/**
 * A title's own page, laid out as the television's streaming apps lay one out: its picture filling
 * the right of the screen and coming to life with its preview, fading out below and to the left
 * into the glow behind the page, where everything about it is written — its lettering, the year and
 * what it is, the badges for who it is for and how it looks and sounds, its genres, what it is
 * about and who is in it — above a list of what can be done with it.
 *
 * Anything more the title has, such as a programme's seasons, carries on straight beneath the
 * actions, rising into view on the first screen rather than waiting below it. The first action is
 * the top of the page: landing on it brings the page back to its top, so the title and its picture
 * are seen whole again, with the Apple TV's focus engine told to scroll there in its own move.
 * Moving between the other actions leaves the page where the television put it. A title with
 * nothing more sits centred on the screen. The actions catch the remote across the whole width of
 * the page, so pressing up from anywhere beneath lands on them rather than only from what sits
 * straight below.
 *
 * @param mediaId - The title, whose picture, lettering and preview these are, or nothing for one
 *   the library does not have yet, which shows its picture still and its name in words.
 * @param name - What it is called, where it has no logo.
 * @param hasLogo - Whether the server holds its logo.
 * @param stillPath - The picture behind it.
 * @param facts - The year, running time, genres and rating, on one line.
 * @param badges - How it looks and sounds: 4K, Dolby Vision, 5.1.
 * @param rating - Its certificate and the board's country, set first among the badges.
 * @param genres - What kind of title it is, set on chips beneath.
 * @param tagline - Its line, where it has one.
 * @param overview - What it is about.
 * @param credits - Who is in it and who made it, a line each.
 * @param children - What can be done with it, as action rows, the first of them the top of the page.
 * @param below - What carries on beneath.
 */
const TitleSpread = ({
  mediaId,
  name,
  hasLogo,
  stillPath,
  facts,
  badges,
  rating = null,
  genres = [],
  tagline,
  overview,
  credits,
  children,
  below,
}: TitleSpreadProps) => {
  const screen = useTheScreen();
  const isStill = useKeepsStill();
  const page = useRef<ScrollView>(null);
  const [actionsAt, setActionsAt] = useState<number | null>(null);
  const [first, ...rest] = Children.toArray(children);
  const picture = {
    width: screen.width * PICTURE_SHARE,
    height: screen.height * PICTURE_HEIGHT_SHARE,
  };

  return (
    <ScrollView
      {...roomAtTheEdge("down")}
      ref={page}
      style={styles.page}
      contentContainerStyle={below !== undefined && Platform.OS === "android" && styles.foot}
      showsVerticalScrollIndicator={false}
      {...(Platform.OS === "ios" ? { snapToAlignment: "item" as const } : {})}
    >
      <FadeIn>
        <View
          style={
            below === undefined ? [styles.alone, { minHeight: screen.height }] : styles.withBelow
          }
        >
          <EdgeFade edge="left" reach={0.6} style={[styles.picture, picture]}>
            <EdgeFade edge="bottom" reach={0.45} style={StyleSheet.absoluteFill}>
              {mediaId === null ? (
                <Artwork path={stillPath} style={StyleSheet.absoluteFill} isUrgent />
              ) : (
                <PreviewBackdrop
                  mediaId={mediaId}
                  stillPath={stillPath}
                  isPlaying
                  style={StyleSheet.absoluteFill}
                />
              )}
            </EdgeFade>
          </EdgeFade>

          <View style={styles.column}>
            <TitleLockup mediaId={mediaId} name={name} hasLogo={hasLogo} />

            <View style={styles.factsRow}>
              <Text style={styles.facts}>{facts}</Text>

              <Badges badges={badges} rating={rating} isSolid />
            </View>

            <GenreChips genres={genres} />

            {tagline === undefined || tagline === null || tagline === "" ? null : (
              <Text style={styles.tagline}>{tagline}</Text>
            )}

            {overview === undefined || overview === null || overview === "" ? null : (
              <Text numberOfLines={5} style={styles.overview}>
                {overview}
              </Text>
            )}

            {credits.length === 0 ? null : (
              <View style={styles.credits}>
                {credits.map((line) => (
                  <Text key={line} numberOfLines={1} style={styles.credit}>
                    {line}
                  </Text>
                ))}
              </View>
            )}

            <View
              style={styles.actions}
              onLayout={(event) => {
                setActionsAt(event.nativeEvent.layout.y);
              }}
            >
              <FocusGuide
                isRemembering
                style={[styles.actionList, { width: screen.width - tokens.space.edge }]}
              >
                <View
                  collapsable={false}
                  {...(actionsAt === null ? {} : { scrollSnapOffset: actionsAt })}
                  onFocus={() => {
                    page.current?.scrollTo({ y: 0, animated: !isStill });
                  }}
                >
                  {first}
                </View>

                {rest}
              </FocusGuide>
            </View>
          </View>
        </View>

        {below}
      </FadeIn>
    </ScrollView>
  );
};

TitleSpread.displayName = "TitleSpread";

const styles = StyleSheet.create({
  page: { flex: 1 },
  foot: { paddingBottom: tokens.space.xl },
  picture: { position: "absolute", top: 0, right: 0 },
  withBelow: { paddingBottom: tokens.space.lg },
  alone: { justifyContent: "center", paddingBottom: tokens.space.xl },
  column: {
    width: COLUMN,
    marginLeft: tokens.space.edge,
    paddingTop: tokens.space.xl + tokens.space.lg,
    gap: tokens.space.sm,
  },
  factsRow: { flexDirection: "row", alignItems: "center", flexWrap: "wrap", gap: tokens.space.sm },
  facts: {
    fontFamily: FONT_FAMILIES.sans,
    color: tokens.colours.muted,
    fontSize: tokens.type.small,
    ...lineOnAndroid(tokens.type.small),
  },
  tagline: {
    fontFamily: FONT_FAMILIES.sans,
    color: tokens.colours.text,
    fontSize: tokens.type.body,
    ...lineOnAndroid(tokens.type.body),
    fontWeight: "700",
  },
  overview: {
    fontFamily: FONT_FAMILIES.sans,
    color: tokens.colours.text,
    fontSize: tokens.type.small,
    lineHeight: 34,
    maxWidth: tokens.ACTION_WIDTH,
  },
  credits: { gap: 4, maxWidth: tokens.ACTION_WIDTH },
  credit: {
    fontFamily: FONT_FAMILIES.sans,
    color: tokens.colours.muted,
    fontSize: tokens.type.small - 2,
    ...lineOnAndroid(tokens.type.small - 2),
    fontStyle: "italic",
  },
  actions: { marginTop: tokens.space.md },
  actionList: { gap: tokens.space.xs, alignItems: "flex-start" },
});

export { TitleSpread };
