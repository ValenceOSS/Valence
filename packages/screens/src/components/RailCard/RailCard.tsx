import { EyeOff as EyeOffIcon, Heart as HeartIcon, X as XIcon } from "@keyline-icons/react";
import { Heart as HeartFilledIcon } from "@keyline-icons/react/fill";
import { RailCard as LabsRailCard } from "@ValenceLabs/core/components/RailCard/RailCard";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { artworkUrl } from "@ValenceClient/library/artworkUrl";
import { cardArtworkOf } from "@ValenceClient/library/cardArtworkOf";
import { isWatchedThrough } from "@ValenceClient/library/isWatchedThrough";
import { libraryQueries } from "@ValenceClient/query/libraryQueries";
import { showSlug } from "@ValenceCore/functions/showSlug";
import { MediaFacts } from "@ValenceScreens/components/MediaFacts/MediaFacts";
import { RailCardArt } from "@ValenceScreens/components/RailCard/components/RailCardArt/RailCardArt";
import { RailCardDetails } from "@ValenceScreens/components/RailCard/components/RailCardDetails/RailCardDetails";
import { RailCardPreview } from "@ValenceScreens/components/RailCard/components/RailCardPreview/RailCardPreview";
import { RailCardRest } from "@ValenceScreens/components/RailCard/components/RailCardRest/RailCardRest";
import { useCardOrigin } from "@ValenceScreens/linking/useCardOrigin";
import { useHereMark } from "@ValenceScreens/linking/useHereMark";
import { useIsHere } from "@ValenceScreens/linking/useIsHere";
import { NOTHING_OPEN } from "@ValenceScreens/navigation/NOTHING_OPEN";
import { useHrefOf } from "@ValenceScreens/navigation/useHrefOf";
import { t } from "@ValenceI18n/t";
import { memo } from "react";
import type { RailCardExtra } from "@ValenceScreens/components/RailCard/components/RailCardDetails/RailCardDetails.types";
import type { RailCardProps } from "@ValenceScreens/components/RailCard/RailCard.types";

/**
 * A title in a row that opens out when a pointer rests on it, playing its preview and showing what
 * it is with the controls for playing or keeping it. A keyboard, a finger or somebody who asked for
 * less motion, none of whom see it open, find the same controls on the title's own page.
 *
 * @param media - The title.
 * @param copies - Other servers' copies of it, each marked beside its own.
 * @param watchedFraction - How far through it this viewer is; for a whole programme, the episode
 *   they are carrying on with, ticked only once every season that has aired is watched.
 * @param unwatchedCount - For a programme, how many episodes are left to watch.
 * @param onPlay - Told to start it, and where from.
 * @param onInspect - Told to open the page about it.
 * @param resumeSeconds - Where they left it.
 * @param onOpenShow - Told to open the programme an episode belongs to.
 * @param isKept - Whether it is kept.
 * @param onToggleKept - Told to keep it, or stop.
 * @param onHide - Told to hide it.
 * @param onDismiss - Told to take it off continue watching.
 * @param isSeries - Whether the card stands for a whole programme, which pressing it opens.
 * @param shape - Whether it stands upright on its poster or lies flat on its backdrop; a programme
 *   always stands upright.
 * @param look - Whether it rests as a card with its name beneath, or as its picture alone.
 * @param drawsLarge - Whether it is drawn wider than a rail draws one.
 * @param growsOnHover - Whether it opens out under a resting pointer, which a card in a dialog does
 *   not.
 * @param isLazy - Whether its picture waits until it comes near the screen.
 * @param flag - What is new about it, across the picture where it rests as the picture alone.
 * @param badges - Words in the corner of its picture.
 */
const RailCardFace = ({
  media,
  copies = [],
  watchedFraction,
  unwatchedCount,
  onPlay,
  onInspect,
  resumeSeconds,
  onOpenShow,
  isKept = false,
  onToggleKept,
  onHide,
  onDismiss,
  isSeries = false,
  shape: askedShape = "wide",
  look = "card",
  drawsLarge = false,
  growsOnHover = true,
  isLazy = false,
  flag,
  badges,
}: RailCardProps) => {
  const shape = isSeries ? "poster" : askedShape;
  const hrefOf = useHrefOf();
  const opensShow = isSeries && onOpenShow !== undefined;
  const href =
    hrefOf === null
      ? undefined
      : opensShow
        ? hrefOf({ ...NOTHING_OPEN, show: media.seriesId ?? showSlug(media.seriesTitle ?? "") })
        : hrefOf({ ...NOTHING_OPEN, inspecting: media.id });
  const inspect = () => {
    if (opensShow) {
      onOpenShow(media);

      return;
    }

    onInspect(media);
  };
  const cardOrigin = useCardOrigin();
  const hereMark = useHereMark();
  const isHere = useIsHere();
  const marks = [media, ...copies].flatMap((one) => {
    const mark = cardOrigin(one.libraryId).origin ?? (isHere(one.libraryId) ? hereMark : null);

    return mark === null ? [] : [mark];
  });
  const shownMarks = marks.some((mark) => mark !== hereMark) ? marks : [];
  const named = media.seriesId ?? showSlug(media.seriesTitle ?? "");
  const cache = useQueryClient();
  const mayBeSeenThrough = isSeries && unwatchedCount === 0;
  const asking = useQuery({
    ...libraryQueries.show(media.libraryId, named === "" ? null : named),
    enabled: mayBeSeenThrough,
  });
  const show = asking.data ?? null;
  const isSeenThrough =
    mayBeSeenThrough &&
    show !== null &&
    isWatchedThrough(show, () => true, new Date().toISOString().slice(0, 10));
  const shownFraction = isSeries
    ? isSeenThrough
      ? 1
      : watchedFraction !== undefined && watchedFraction < 1
        ? watchedFraction
        : undefined
    : watchedFraction;
  const { wide: wideUrl, resting: restingUrl } = cardArtworkOf(media, {
    shape,
    isSeries,
    drawsLarge,
  });
  const logoUrl = media.hasLogo ? artworkUrl(media.id, "logo", { size: "medium" }) : undefined;
  const stillUrl = look === "art" ? wideUrl : restingUrl;
  const extras: RailCardExtra[] = [
    ...(onToggleKept === undefined
      ? []
      : [
          {
            id: "keep",
            label: isKept ? t("screens.bookDialog.stopKeeping") : t("screens.bookDialog.keep"),
            icon: isKept ? HeartFilledIcon : HeartIcon,
            closes: false,
            onChoose: () => {
              onToggleKept(media);
            },
          },
        ]),
    ...(onDismiss === undefined
      ? []
      : [
          {
            id: "dismiss",
            label: t("screens.railCard.removeFromContinueWatching"),
            icon: XIcon,
            closes: true,
            onChoose: () => {
              onDismiss(media);
            },
          },
        ]),
    ...(onHide === undefined
      ? []
      : [
          {
            id: "hide",
            label: t("common.hide"),
            icon: EyeOffIcon,
            closes: true,
            onChoose: () => {
              onHide(media);
            },
          },
        ]),
  ];

  return (
    <LabsRailCard
      picture={wideUrl ?? restingUrl ?? ""}
      grows={growsOnHover}
      className="w-full"
      onPress={inspect}
      pressLabel={t("screens.railCard.moreAboutValue", {
        value: media.seriesTitle ?? media.title,
      })}
      preview={
        <RailCardPreview
          mediaId={media.id}
          durationSeconds={media.durationSeconds}
          backdropUrl={wideUrl ?? null}
          {...(stillUrl === undefined ? {} : { stillUrl })}
          coversOpening={look === "art" || restingUrl === wideUrl}
          {...(look === "art" && logoUrl !== undefined ? { logoUrl } : {})}
        />
      }
      details={
        <RailCardDetails
          media={media}
          isSeries={isSeries}
          unwatchedCount={unwatchedCount}
          isSeenThrough={isSeenThrough}
          shownFraction={shownFraction}
          resumeSeconds={resumeSeconds}
          extras={extras}
          onPlay={onPlay}
          onOpenShow={onOpenShow}
        />
      }
    >
      <span
        className="contents"
        onPointerEnter={(event) => {
          if (event.pointerType !== "mouse") {
            return;
          }

          if (!isSeries) {
            void cache.prefetchQuery(libraryQueries.detail(media.id));
          } else if (named !== "") {
            void cache.prefetchQuery(libraryQueries.show(media.libraryId, named));
          }
        }}
      >
        {look === "art" ? (
          <RailCardArt
            title={media.seriesTitle ?? media.title}
            imageUrl={wideUrl}
            logoUrl={logoUrl}
            flag={flag}
            watchedFraction={shownFraction}
            href={href}
            onSelect={inspect}
            isLazy={isLazy}
          />
        ) : (
          <RailCardRest
            {...(isSeries || media.seriesTitle === null || media.seriesTitle === undefined
              ? {}
              : { eyebrow: media.title })}
            title={media.seriesTitle ?? media.title}
            subtitle={<MediaFacts media={media} hasEpisode={!isSeries} />}
            shape={shape}
            imageUrl={restingUrl}
            badges={badges}
            marks={shownMarks}
            {...(unwatchedCount === undefined
              ? {}
              : {
                  count: unwatchedCount,
                  countLabel: t("common.countEpisodesLeft", { count: unwatchedCount }),
                })}
            watchedFraction={shownFraction}
            href={href}
            onSelect={inspect}
            isLazy={isLazy}
          />
        )}
      </span>
    </LabsRailCard>
  );
};

const RailCard = memo(RailCardFace);

RailCard.displayName = "RailCard";

export { RailCard };
