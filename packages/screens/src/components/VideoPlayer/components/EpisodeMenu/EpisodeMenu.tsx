import { useEffect, useMemo, useRef, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { ChevronDown, ListVideo } from "@keyline-icons/react";
import {
  CircleCheck as CircleCheckFilled,
  ListVideo as ListVideoFilled,
} from "@keyline-icons/react/fill";
import { Button } from "@ValenceLabs/core/components/Button/Button";
import { ButtonMenu } from "@ValenceLabs/core/components/ButtonMenu/ButtonMenu";
import { DropdownRadioGroup } from "@ValenceLabs/core/components/DropdownRadioGroup/DropdownRadioGroup";
import { DropdownRadioItem } from "@ValenceLabs/core/components/DropdownRadioItem/DropdownRadioItem";
import { Icon } from "@ValenceLabs/core/components/Icon/Icon";
import { Popover } from "@ValenceLabs/core/components/Popover/Popover";
import { Progress } from "@ValenceLabs/core/components/Progress/Progress";
import { ScrollArea } from "@ValenceLabs/core/components/ScrollArea/ScrollArea";
import { cn } from "@ValenceLabs/core/functions/cn";
import { artworkUrl } from "@ValenceClient/library/artworkUrl";
import { describeLength } from "@ValenceClient/books/describeLength";
import { nameSeason } from "@ValenceClient/library/nameSeason";
import { libraryQueries } from "@ValenceClient/query/libraryQueries";
import { describeEpisodeNumbers } from "@ValenceCore/functions/describeEpisodeNumbers";
import { Equaliser } from "@ValenceScreens/components/Equaliser/Equaliser";
import { PLAYER_MENU_OFFSET } from "@ValenceScreens/components/VideoPlayer/PLAYER_MENU_OFFSET";
import { gatherSeasons } from "@ValenceScreens/components/VideoPlayer/components/EpisodeMenu/gatherSeasons";
import type { EpisodeMenuProps } from "@ValenceScreens/components/VideoPlayer/components/EpisodeMenu/EpisodeMenu.types";
import { t } from "@ValenceI18n/t";

const NO_SEASON = "none";

/**
 * Names a season for the switcher, falling back to a neutral name for anything the scanner could
 * not place in one.
 *
 * @param seasonNumber - The season, where it is known.
 * @returns What to call it.
 */
const headingOf = (seasonNumber: number | null): string =>
  seasonNumber === null ? t("common.episodes") : nameSeason(seasonNumber);

/**
 * Offers every episode of the programme without leaving the player, one season at a time, laid
 * out as the chapter list is: each episode a row with its still, its title, what happens in it,
 * its number and how long it runs or that it has been watched. What each is about comes from the
 * programme's own listing, read once as the menu opens. The one on now is outlined and the rest sit quieter
 * until pointed at. A season switcher heads the list where
 * there is more than one season. Opens on the season playing, scrolled to the episode on now.
 *
 * @param episodes - Every episode of the programme.
 * @param playingId - Which one is on now.
 * @param onSelect - Called with the episode they chose.
 * @param watchedFractionFor - How to ask how far through a given episode they are.
 * @param onOpenChange - Called as the menu opens or closes, so the bar stays put while it is open.
 * @param isDisabled - Whether the menu is inert, as it is while a session is starting.
 * @param isPlaying - Whether the player is playing, so the mark on the one on now moves with it.
 */
const EpisodeMenu = ({
  episodes,
  playingId,
  onSelect,
  watchedFractionFor,
  onOpenChange,
  isDisabled = false,
  isPlaying = true,
}: EpisodeMenuProps) => {
  const [isOpen, setIsOpen] = useState(false);
  const [shownSeason, setShownSeason] = useState<number | null>(null);
  const playingRef = useRef<HTMLLIElement | null>(null);

  const seasons = useMemo(() => gatherSeasons(episodes), [episodes]);
  const playing = episodes.find((episode) => episode.id === playingId) ?? null;
  const listing = useQuery({
    ...libraryQueries.show(playing?.libraryId ?? null, playing?.seriesId ?? null),
    enabled: isOpen && playing !== null && (playing.seriesId ?? null) !== null,
  });
  const overviewOf = (episode: (typeof episodes)[number]): string | null =>
    listing.data?.shape
      ?.find((one) => one.seasonNumber === episode.seasonNumber)
      ?.episodes.find((one) => one.episodeNumber === episode.episodeNumber)?.overview ?? null;

  useEffect(() => {
    if (isOpen) {
      playingRef.current?.scrollIntoView({ block: "nearest" });
    }
  }, [isOpen]);

  if (episodes.length === 0) {
    return null;
  }

  const show = (next: boolean) => {
    if (next) {
      setShownSeason(playing?.seasonNumber ?? seasons[0]?.seasonNumber ?? null);
    }

    setIsOpen(next);
    onOpenChange?.(next);
  };

  const season = seasons.find((candidate) => candidate.seasonNumber === shownSeason) ?? seasons[0];
  const seasonId = (seasonNumber: number | null | undefined) =>
    seasonNumber === null || seasonNumber === undefined ? NO_SEASON : seasonNumber.toString();

  return (
    <Popover
      label={t("common.episodes")}
      title={playing?.seriesTitle ?? t("common.episodes")}
      open={isOpen}
      onOpenChange={show}
      side="top"
      offset={PLAYER_MENU_OFFSET}
      padding="none"
      className="w-[min(27rem,calc(100vw-1.5rem))]"
      {...(seasons.length < 2
        ? {}
        : {
            actions: (
              <Button
                variant="ghost"
                size="sm"
                aria-label={t("screens.seasonChooser.seasons")}
                tooltip={false}
              >
                {headingOf(season?.seasonNumber ?? null)}
                <Icon of={ChevronDown} size={14} />
                <ButtonMenu align="end">
                  <DropdownRadioGroup
                    value={seasonId(season?.seasonNumber)}
                    onValueChange={(id: string) => {
                      setShownSeason(id === NO_SEASON ? null : Number(id));
                    }}
                  >
                    {seasons.map((each) => (
                      <DropdownRadioItem
                        key={seasonId(each.seasonNumber)}
                        value={seasonId(each.seasonNumber)}
                      >
                        {headingOf(each.seasonNumber)}
                      </DropdownRadioItem>
                    ))}
                  </DropdownRadioGroup>
                </ButtonMenu>
              </Button>
            ),
          })}
      trigger={
        <Button
          variant="ghost"
          size="lg"
          shape="pill"
          icon={isOpen ? ListVideoFilled : ListVideo}
          label={t("common.episodes")}
          pressed={isOpen}
          disabled={isDisabled}
        />
      }
    >
      <ScrollArea maxHeight="min(30rem, 60vh)" contentClassName="p-1.5">
        <ul className="flex flex-col gap-0.5">
          {(season?.episodes ?? []).map((episode) => {
            const isOn = episode.id === playingId;
            const watched = watchedFractionFor?.(episode.id);
            const isWatched = watched !== undefined && watched >= 1;
            const through = watched !== undefined && watched > 0 && !isWatched ? watched : null;
            const overview = overviewOf(episode);
            const number =
              episode.episodeNumber === null || episode.episodeNumber === undefined
                ? null
                : describeEpisodeNumbers(episode.episodeNumber, episode.episodeNumberEnd);

            return (
              <li
                key={episode.id}
                {...(isOn
                  ? {
                      ref: (element: HTMLLIElement | null) => {
                        playingRef.current = element;
                      },
                    }
                  : {})}
              >
                <Button
                  variant="ghost"
                  tooltip={false}
                  aria-current={isOn ? "true" : undefined}
                  pressed={isOn}
                  onClick={() => {
                    show(false);
                    onSelect(episode);
                  }}
                  className="flex h-auto w-full items-start justify-start gap-3 p-1.5 text-start"
                >
                  <span className="relative block aspect-video w-22 shrink-0 overflow-hidden rounded-md bg-void">
                    {episode.hasBackdrop === true ? (
                      <img
                        src={artworkUrl(episode.id, "backdrop", { size: "small" })}
                        alt=""
                        loading="lazy"
                        className="size-full object-cover"
                      />
                    ) : null}
                  </span>

                  <span className="flex min-w-0 flex-1 flex-col gap-1">
                    <span
                      className={cn("truncate text-sm", isOn ? "font-semibold" : "font-medium")}
                    >
                      {episode.title}
                    </span>

                    {overview === null || overview === "" ? null : (
                      <span className="line-clamp-2 text-xs leading-snug font-normal text-muted">
                        {overview}
                      </span>
                    )}

                    <span className="flex items-center gap-1.5 truncate text-xs font-normal text-muted tabular-nums">
                      {isOn ? (
                        <Equaliser
                          label={t("common.nowPlaying")}
                          isMoving={isPlaying}
                          className="text-text"
                        />
                      ) : null}
                      {number === null
                        ? null
                        : t("screens.showDialog.missingRow.episodeEpisodeNumber", {
                            episodeNumber: number,
                          })}
                    </span>

                    {through === null ? null : (
                      <Progress label={episode.title} value={through} max={1} thin full />
                    )}
                  </span>

                  <span className="flex w-12 shrink-0 justify-end pt-0.5 pe-1 text-xs font-normal text-muted tabular-nums">
                    {isWatched ? (
                      <Icon
                        of={CircleCheckFilled}
                        size={16}
                        tone="success"
                        label={t("common.watched")}
                      />
                    ) : (
                      describeLength(episode.durationSeconds)
                    )}
                  </span>
                </Button>
              </li>
            );
          })}
        </ul>
      </ScrollArea>
    </Popover>
  );
};

EpisodeMenu.displayName = "EpisodeMenu";

export { EpisodeMenu };
