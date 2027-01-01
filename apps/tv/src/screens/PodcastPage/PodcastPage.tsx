import { useEffect, useState } from "react";
import { ActivityIndicator, FlatList, StyleSheet, Text, View } from "react-native";
import { Check, Play, Plus } from "@keyline-icons/react-native";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { describeEpisode } from "@ValenceClient/podcasts/describeEpisode";
import { followPodcast } from "@ValenceClient/podcasts/fetchPodcasts";
import { usePlayEpisode } from "@ValenceClient/podcasts/usePlayEpisode";
import { theMusicPlayer } from "@ValenceClient/music/theMusicPlayer";
import { useMusicPlayer } from "@ValenceClient/music/useMusicPlayer";
import { podcastQueries } from "@ValenceClient/query/podcastQueries";
import { Button } from "@ValenceTv/components/Button/Button";
import { FadeIn } from "@ValenceTv/components/FadeIn/FadeIn";
import { MusicCover } from "@ValenceTv/components/MusicCover/MusicCover";
import { NumberedRow } from "@ValenceTv/components/NumberedRow/NumberedRow";
import { useRoomToFill } from "@ValenceTv/layout/useRoomToFill";
import { lineOnAndroid } from "@ValenceTv/theme/lineOnAndroid";
import { roomAtTheEdge } from "@ValenceTv/theme/roomAtTheEdge";
import { tokens } from "@ValenceTv/theme/tokens";
import type { PodcastPageProps } from "@ValenceTv/screens/PodcastPage/PodcastPage.types";
import { t } from "@ValenceI18n/t";
import { FONT_FAMILIES } from "@ValenceNative/theme/FONT_FAMILIES";

const COVER = 360;

/**
 * A podcast, as the television shows an album: its artwork beside its name and who makes it, Play
 * and Follow beneath, then every episode newest first, each played from where it was left when
 * chosen. Play starts the newest episode not yet finished. The page is lit by its own artwork.
 *
 * @param showKey - The show.
 * @param onPlayed - Told once an episode has started, to show it.
 * @param onLight - Told which picture lights the page.
 */
const PodcastPage = ({ showKey, onPlayed, onLight }: PodcastPageProps) => {
  const read = useQuery(podcastQueries.show(showKey));
  const cache = useQueryClient();
  const room = useRoomToFill();
  const playEpisode = usePlayEpisode();
  const { state } = useMusicPlayer(theMusicPlayer());
  const [following, setFollowing] = useState<boolean | null>(null);
  const art = read.data?.show.artworkUrl ?? null;

  useEffect(() => {
    onLight(art);
  }, [art, onLight]);

  if (read.isPending) {
    return (
      <View style={styles.waiting}>
        <ActivityIndicator size="large" color={tokens.colours.text} />
      </View>
    );
  }

  if (read.data === undefined) {
    return (
      <View style={styles.waiting}>
        <Text style={styles.facts}>{t("common.thatPodcastCouldNotBeRead")}</Text>
      </View>
    );
  }

  const { show, episodes } = read.data;
  const isFollowed = following ?? show.isFollowed;
  const next = episodes.find((episode) => !episode.isFinished) ?? episodes[0];

  const header = (
    <View style={styles.header}>
      <MusicCover kind="podcast" art={show.artworkUrl} size={COVER} isUrgent />

      <View style={styles.about}>
        <Text style={styles.kind}>{t("common.podcast")}</Text>
        <Text numberOfLines={2} style={styles.title}>
          {show.title}
        </Text>
        {show.author === null ? null : (
          <Text numberOfLines={1} style={styles.by}>
            {show.author}
          </Text>
        )}
        <Text style={styles.facts}>{t("common.count.episodes", { count: episodes.length })}</Text>

        <View style={styles.actions}>
          <Button
            label={t("common.play")}
            icon={Play}
            variant="primary"
            hasPreferredFocus
            isDisabled={next === undefined}
            onPress={() => {
              if (next !== undefined) {
                playEpisode(next);
                onPlayed();
              }
            }}
          />
          <Button
            label={isFollowed ? t("common.following") : t("common.follow")}
            icon={isFollowed ? Check : Plus}
            variant="secondary"
            onPress={() => {
              const wanted = !isFollowed;

              setFollowing(wanted);
              void followPodcast(show.key, wanted).then((agreed) => {
                if (!agreed) {
                  setFollowing(!wanted);
                }

                void cache.invalidateQueries({ queryKey: podcastQueries.key });
              });
            }}
          />
        </View>
      </View>
    </View>
  );

  return (
    <FadeIn>
      <View style={styles.page} onLayout={room.onLayout}>
        {room.height === null ? null : (
          <FlatList
            {...roomAtTheEdge("down")}
            style={{ height: room.height }}
            data={episodes}
            keyExtractor={(episode) => episode.key}
            contentContainerStyle={styles.inside}
            showsVerticalScrollIndicator={false}
            ListHeaderComponent={header}
            renderItem={({ item, index }) => (
              <View style={styles.episode}>
                <NumberedRow
                  label={item.title}
                  title={item.title}
                  detail={describeEpisode(item, false)}
                  length={item.durationSeconds ?? 0}
                  place={index}
                  isCurrent={state.episode?.key === item.key}
                  isPlaying={state.isPlaying}
                  onPress={() => {
                    playEpisode(item);
                    onPlayed();
                  }}
                />
              </View>
            )}
          />
        )}
      </View>
    </FadeIn>
  );
};

PodcastPage.displayName = "PodcastPage";

const styles = StyleSheet.create({
  page: { flex: 1 },
  waiting: { flex: 1, alignItems: "center", justifyContent: "center" },
  inside: { paddingTop: tokens.space.xl, paddingBottom: tokens.space.xl },
  header: {
    flexDirection: "row",
    alignItems: "flex-end",
    gap: tokens.space.xl,
    paddingHorizontal: tokens.space.edge,
    paddingBottom: tokens.space.lg,
  },
  about: { flex: 1, gap: tokens.space.xs },
  kind: {
    fontFamily: FONT_FAMILIES.sans,
    color: tokens.colours.muted,
    fontSize: tokens.type.small,
    ...lineOnAndroid(tokens.type.small),
    fontWeight: "600",
    textTransform: "uppercase",
    letterSpacing: 2,
  },
  title: {
    fontFamily: FONT_FAMILIES.sans,
    color: tokens.colours.text,
    fontSize: tokens.type.hero,
    ...lineOnAndroid(tokens.type.hero),
    fontWeight: "800",
  },
  by: {
    fontFamily: FONT_FAMILIES.sans,
    color: tokens.colours.text,
    fontSize: tokens.type.body,
    ...lineOnAndroid(tokens.type.body),
    fontWeight: "600",
  },
  facts: {
    fontFamily: FONT_FAMILIES.sans,
    color: tokens.colours.muted,
    fontSize: tokens.type.small,
    ...lineOnAndroid(tokens.type.small),
  },
  actions: { flexDirection: "row", gap: tokens.space.md, marginTop: tokens.space.md },
  episode: { paddingHorizontal: tokens.space.edge - tokens.space.md },
});

export { PodcastPage };
