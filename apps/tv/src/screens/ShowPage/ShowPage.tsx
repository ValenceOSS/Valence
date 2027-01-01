import { useIsWatchingKids } from "@ValenceClient/profiles/useIsWatchingKids";
import { useWatchingMay } from "@ValenceClient/profiles/useWatchingMay";
import { useState } from "react";
import { ActivityIndicator, FlatList, StyleSheet, Text, View } from "react-native";
import { useQuery } from "@tanstack/react-query";
import { CircleCheck, EyeOff, Plus, RotateCcw, Shuffle, Star } from "@keyline-icons/react-native";
import { Play } from "@keyline-icons/react-native/fill";
import { libraryQueries } from "@ValenceClient/query/libraryQueries";
import { artworkUrl } from "@ValenceClient/library/artworkUrl";
import { isShowMissingEpisodes } from "@ValenceClient/library/isShowMissingEpisodes";
import { nameSeason } from "@ValenceClient/library/nameSeason";
import { useRequestableKinds } from "@ValenceClient/requests/useRequestableKinds";
import { useWhatIMayDo } from "@ValenceClient/session/useWhatIMayDo";
import { pickUpFrom } from "@ValenceClient/library/pickUpFrom";
import { watchedAtFor } from "@ValenceClient/playback/watchedAtFor";
import { qualityBadges } from "@ValenceClient/library/qualityBadges";
import { useHidden } from "@ValenceClient/library/useHidden";
import { useRate } from "@ValenceClient/library/useRate";
import { useStars } from "@ValenceClient/library/useStars";
import { resumeFor } from "@ValenceClient/playback/resumeFor";
import { formatDuration } from "@ValenceCore/functions/formatDuration";
import { canShuffle } from "@ValenceCore/functions/canShuffle";
import { randomEpisode } from "@ValenceCore/functions/randomEpisode";
import { watchedFraction } from "@ValenceContracts/schemas/WatchProgress";
import { ActionRow } from "@ValenceTv/components/ActionRow/ActionRow";
import { EpisodeCard } from "@ValenceTv/components/EpisodeCard/EpisodeCard";
import { TabBar } from "@ValenceTv/components/TabBar/TabBar";
import { TitleSpread } from "@ValenceTv/components/TitleSpread/TitleSpread";
import { PluginPanels } from "@ValenceTv/components/PluginPanels/PluginPanels";
import { StarChoice } from "@ValenceTv/components/StarChoice/StarChoice";
import { CastRow } from "@ValenceTv/components/CastRow/CastRow";
import { DetailsRow } from "@ValenceTv/components/DetailsRow/DetailsRow";
import { describeTitleDetails } from "@ValenceClient/library/describeTitleDetails";
import { useMenuButton } from "@ValenceTv/navigation/useMenuButton";
import { useConfirmHiding } from "@ValenceNative/library/useConfirmHiding";
import { joinFacts } from "@ValenceTv/library/joinFacts";
import { ratingOf } from "@ValenceTv/library/ratingOf";
import { useProgress } from "@ValenceTv/library/useProgress";
import { useMarkWatched } from "@ValenceTv/library/useMarkWatched";
import { lineOnAndroid } from "@ValenceTv/theme/lineOnAndroid";
import { roomAtTheEdge } from "@ValenceTv/theme/roomAtTheEdge";
import { tokens } from "@ValenceTv/theme/tokens";
import { useOriginOf } from "@ValenceClient/linking/useOriginOf";
import { whereFrom } from "@ValenceClient/linking/whereFrom";
import type { MediaSummary } from "@ValenceContracts/schemas/Library";
import type { ShowDetail } from "@ValenceContracts/schemas/Show";
import type { ShowPageProps } from "@ValenceTv/screens/ShowPage/ShowPage.types";
import { placeOfEpisode } from "@ValenceTv/library/placeOfEpisode";
import { t } from "@ValenceI18n/t";
import { LikeThisShelf } from "@ValenceTv/components/LikeThisShelf/LikeThisShelf";
import { FONT_FAMILIES } from "@ValenceNative/theme/FONT_FAMILIES";

const STARRING = 4;

/**
 * How a season is keyed in the row of seasons, where a season without a number is kept apart.
 *
 * @param seasonNumber - The season.
 * @returns Its key.
 */
const seasonKey = (seasonNumber: number | null): string =>
  seasonNumber === null ? "other" : seasonNumber.toString();

/**
 * What the catalogue says happens in an episode, where it says anything.
 *
 * @param show - The programme, with the catalogue's view of its seasons.
 * @param episode - The episode.
 * @returns What happens in it, or nothing.
 */
const overviewOf = (show: ShowDetail, episode: MediaSummary): string | null =>
  show.shape
    ?.find((season) => season.seasonNumber === episode.seasonNumber)
    ?.episodes.find((one) => one.episodeNumber === episode.episodeNumber)?.overview ?? null;

/**
 * A programme's own page: everything about it beside its picture, the episode this viewer would
 * carry on with and what happens in it, the ways to watch — carry on, start from the first, or
 * shuffle from an episode picked at random, listed together — and beneath, its seasons, landing on
 * one showing its episodes. Each season's row starts from its
 * first episode, rather than wherever the last season's was left. The programme can be given stars
 * from the panel down the right, which Menu closes, or hidden, once asked, where the owner lets
 * this profile change its settings. Where the catalogue
 * lists aired episodes the library does not hold, somebody who may ask for shows can ask for more
 * of it. Last come its cast, whether it is still running or has ended, and the films and programmes
 * most like it.
 *
 * @param libraryId - The library the programme is in.
 * @param showId - The programme.
 * @param viewerId - Who is watching, whose stars and hiding they are.
 * @param onOpenPerson - Told whose page to open, from the cast.
 * @param onOpen - Told to open the page of a title like this one.
 * @param onPlay - Told to play an episode, and from where.
 * @param onShuffle - Told to start shuffling the programme from an episode picked at random.
 * @param onRequestMore - Told to open the show's catalogue page, to ask for more of it.
 */
const ShowPage = ({
  libraryId,
  showId,
  viewerId,
  onOpenPerson,
  onOpen,
  onPlay,
  onShuffle,
  onRequestMore,
}: ShowPageProps) => {
  const { progress } = useProgress();
  const asked = useQuery(libraryQueries.show(libraryId, showId));
  const originOf = useOriginOf();
  const show = asked.data ?? null;
  const seriesId = show?.seriesId ?? null;
  const hiding = useHidden(viewerId);
  const rate = useRate(viewerId);
  const stars = useStars(viewerId, { seriesId: seriesId ?? "" });
  const isKids = useIsWatchingKids();
  const mayChangeSettings = useWatchingMay("mayChangeSettings");
  const [isRating, setIsRating] = useState(false);
  const { may } = useWhatIMayDo();
  const kinds = useRequestableKinds();
  const mayAskForShows = may("requests.ask") && kinds.has("series");

  useConfirmHiding(hiding);
  useMenuButton(
    isRating
      ? () => {
          setIsRating(false);
        }
      : null,
    true,
  );
  const cover = useQuery(libraryQueries.detail(show?.coverMediaId ?? null));
  const [chosen, setChosen] = useState<string | null>(null);
  const mark = useMarkWatched();

  if (show === null) {
    return (
      <View style={styles.waiting}>
        {asked.isPending ? (
          <ActivityIndicator size="large" color={tokens.colours.text} />
        ) : (
          <Text style={styles.problem}>{t("tv.showPage.thisProgrammeCouldNotBeFound")}</Text>
        )}
      </View>
    );
  }

  const carryingOn = pickUpFrom(show, {
    resumeFor: (mediaId) => resumeFor(progress, mediaId),
    isFinished: (mediaId) => progress.get(mediaId)?.isFinished === true,
    watchedAt: (mediaId) => watchedAtFor(progress, mediaId),
  });

  const seasons = show.seasons.map((season) => ({
    id: seasonKey(season.seasonNumber),
    label: nameSeason(season.seasonNumber),
    episodes: season.episodes,
  }));

  const first = seasons[0]?.episodes[0] ?? null;
  const everyEpisode = show.seasons.flatMap((season) => season.episodes);

  const current =
    chosen ??
    (carryingOn === null
      ? (seasons[0]?.id ?? "")
      : seasonKey(carryingOn.episode.seasonNumber ?? null));

  const episodes = seasons.find((season) => season.id === current)?.episodes ?? [];
  const starring = isKids
    ? []
    : (cover.data?.metadata.cast ?? []).slice(0, STARRING).map((one) => one.name);
  const genres = show.genres ?? [];
  const watched = carryingOn === null ? undefined : progress.get(carryingOn.episode.id);
  const isSeasonWatched =
    episodes.length > 0 && episodes.every((one) => progress.get(one.id)?.isFinished === true);

  const page = (
    <TitleSpread
      mediaId={show.coverMediaId}
      name={show.title}
      hasLogo={cover.data?.metadata.hasLogo ?? false}
      stillPath={artworkUrl(show.coverMediaId, "backdrop", { isOfTitle: true })}
      facts={joinFacts([
        whereFrom(originOf(libraryId)),
        show.year?.toString(),
        t("common.count.seasons", { count: show.seasonCount }),
        typeof show.rating === "number" ? `★ ${show.rating.toFixed(1)}` : null,
      ])}
      badges={cover.data === undefined || cover.data === null ? [] : qualityBadges(cover.data)}
      rating={
        cover.data === undefined || cover.data === null ? null : ratingOf(cover.data.metadata)
      }
      genres={genres}
      tagline={
        carryingOn === null
          ? null
          : `${placeOfEpisode(carryingOn.episode)} · ${carryingOn.episode.title}`
      }
      overview={
        show.overview ?? (carryingOn === null ? null : overviewOf(show, carryingOn.episode))
      }
      credits={
        starring.length === 0 ? [] : [t("common.starringValue", { value: starring.join(", ") })]
      }
      below={
        <View style={styles.below}>
          {seasons.length > 1 ? (
            <View style={styles.seasons}>
              <TabBar tabs={seasons} current={current} onChoose={setChosen} />
            </View>
          ) : (
            <Text style={styles.heading}>{t("common.episodes")}</Text>
          )}

          <FlatList
            {...roomAtTheEdge("along")}
            key={current}
            horizontal
            data={episodes}
            keyExtractor={(episode) => episode.id}
            showsHorizontalScrollIndicator={false}
            style={styles.row}
            contentContainerStyle={styles.inside}
            renderItem={({ item }) => {
              const seen = progress.get(item.id);

              return (
                <EpisodeCard
                  episode={item}
                  overview={overviewOf(show, item)}
                  isWatched={seen?.isFinished === true}
                  onPress={(episode) => {
                    onPlay(episode, resumeFor(progress, episode.id) ?? 0);
                  }}
                  onHold={(episode) => {
                    mark([episode], progress.get(episode.id)?.isFinished !== true);
                  }}
                  {...(seen === undefined ? {} : { watchedFraction: watchedFraction(seen) })}
                />
              );
            }}
          />

          {isKids ? null : (
            <>
              <CastRow cast={cover.data?.metadata.cast ?? []} onOpen={onOpenPerson} />

              <DetailsRow details={describeTitleDetails({ status: cover.data?.metadata.status })} />
            </>
          )}

          <LikeThisShelf mediaId={show.coverMediaId} progress={progress} onOpen={onOpen} />

          <PluginPanels on="series" subjectId={showId} />
        </View>
      }
    >
      {carryingOn === null ? null : (
        <ActionRow
          label={
            carryingOn.isResuming
              ? t("tv.showPage.resumeEpisodeFromStartSeconds", {
                  episode: placeOfEpisode(carryingOn.episode),
                  startSeconds: formatDuration(carryingOn.startSeconds),
                })
              : t("tv.showPage.playEpisode", { episode: placeOfEpisode(carryingOn.episode) })
          }
          icon={Play}
          hasPreferredFocus
          onPress={() => {
            onPlay(carryingOn.episode, carryingOn.startSeconds);
          }}
          {...(carryingOn.isResuming && watched !== undefined
            ? { watchedFraction: watchedFraction(watched) }
            : {})}
        />
      )}

      {first === null || carryingOn === null || carryingOn.episode.id === first.id ? null : (
        <ActionRow
          label={t("tv.showPage.playFromTheFirstEpisode")}
          icon={RotateCcw}
          onPress={() => {
            onPlay(first, 0);
          }}
        />
      )}

      {onShuffle === undefined || !canShuffle(everyEpisode) ? null : (
        <ActionRow
          label={t("common.shuffleEpisodes")}
          icon={Shuffle}
          onPress={() => {
            const picked = randomEpisode(everyEpisode, new Set());

            if (picked !== null) {
              onShuffle(picked);
            }
          }}
        />
      )}

      {episodes.length === 0 ? null : (
        <ActionRow
          label={
            isSeasonWatched
              ? seasons.length > 1
                ? t("tv.showPage.markThisSeasonUnwatched")
                : t("tv.showPage.markEveryEpisodeUnwatched")
              : seasons.length > 1
                ? t("tv.showPage.markThisSeasonWatched")
                : t("tv.showPage.markEveryEpisodeWatched")
          }
          icon={CircleCheck}
          onPress={() => {
            mark(episodes, !isSeasonWatched);
          }}
        />
      )}

      {isKids || seriesId === null ? null : (
        <ActionRow
          label={stars === null ? t("tv.rating.rateIt") : t("common.yourRating")}
          {...(stars === null ? {} : { detail: t("common.count.stars", { count: stars }) })}
          icon={Star}
          onPress={() => {
            setIsRating(true);
          }}
        />
      )}

      {onRequestMore === undefined ||
      !mayAskForShows ||
      show.tmdbId === null ||
      show.tmdbId === undefined ||
      !isShowMissingEpisodes(show, new Date().toISOString().slice(0, 10)) ? null : (
        <ActionRow
          label={t("common.requestMore")}
          icon={Plus}
          onPress={() => {
            if (show.tmdbId !== null && show.tmdbId !== undefined) {
              onRequestMore(show.tmdbId);
            }
          }}
        />
      )}

      {seriesId === null || !mayChangeSettings ? null : (
        <ActionRow
          label={t("common.hide")}
          icon={EyeOff}
          onPress={() => {
            hiding.ask({
              id: show.coverMediaId,
              title: show.title,
              seriesId,
              seriesTitle: show.title,
            });
          }}
        />
      )}
    </TitleSpread>
  );

  return (
    <View style={styles.page}>
      {page}

      {isRating && seriesId !== null ? (
        <StarChoice
          title={show.title}
          given={stars}
          onChoose={(chosen) => {
            rate({ seriesId }, chosen);
            setIsRating(false);
          }}
        />
      ) : null}
    </View>
  );
};

ShowPage.displayName = "ShowPage";

const styles = StyleSheet.create({
  page: { flex: 1 },
  waiting: { flex: 1, alignItems: "center", justifyContent: "center" },
  problem: {
    fontFamily: FONT_FAMILIES.sans,
    color: tokens.colours.muted,
    fontSize: tokens.type.body,
    ...lineOnAndroid(tokens.type.body),
  },
  below: { gap: tokens.space.sm, paddingBottom: tokens.space.xl },
  seasons: { paddingHorizontal: tokens.space.edge },
  heading: {
    fontFamily: FONT_FAMILIES.sans,
    color: tokens.colours.text,
    fontSize: tokens.type.body,
    ...lineOnAndroid(tokens.type.body),
    fontWeight: "600",
    paddingHorizontal: tokens.space.edge,
  },
  row: { overflow: "visible" },
  inside: {
    paddingHorizontal: tokens.space.edge,
    paddingVertical: tokens.space.md,
    gap: tokens.space.md,
  },
});

export { ShowPage };
