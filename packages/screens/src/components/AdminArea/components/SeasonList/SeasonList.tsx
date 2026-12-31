import { useState } from "react";
import { ChevronRight as ChevronRightIcon } from "@keyline-icons/react";
import { GroupedMenu } from "@ValenceScreens/components/GroupedMenu/GroupedMenu";
import { Badge } from "@ValenceLabs/core/components/Badge/Badge";
import { Button } from "@ValenceLabs/core/components/Button/Button";
import { Icon } from "@ValenceLabs/core/components/Icon/Icon";
import { Switch } from "@ValenceLabs/core/components/Switch/Switch";
import { cn } from "@ValenceLabs/core/functions/cn";
import { nameSeason } from "@ValenceClient/library/nameSeason";
import { describeCourSpan } from "@ValenceClient/requests/describeCourSpan";
import { Card } from "@ValenceLabs/core/components/Card/Card";
import { TITLE_PART_LOOKS } from "@ValenceScreens/requests/TITLE_PART_LOOKS";
import { SearchButtons } from "@ValenceScreens/components/AdminArea/components/TitlePage/components/SearchButtons/SearchButtons";
import { EpisodeTable } from "@ValenceScreens/components/AdminArea/components/EpisodeTable/EpisodeTable";
import type { TitleEpisode, TitleSeason } from "@ValenceClient/requests/seasonsOfTitle";
import type { TitlePart } from "@ValenceClient/requests/TitlePart.types";
import type { SeasonListProps } from "@ValenceScreens/components/AdminArea/components/SeasonList/SeasonList.types";
import { t } from "@ValenceI18n/t";

const EPISODES_SPACED_OUT = 60;

const WORST_FIRST: readonly (TitlePart | "notAsked")[] = [
  "failed",
  "gone",
  "downloading",
  "searching",
  "queued",
  "missing",
  "absent",
  "toApprove",
  "waiting",
];

/**
 * What a season's badge says: where its worst episode stands, or nothing where all of it is here.
 *
 * @param season - The season.
 * @returns The part to badge it as, or nothing.
 */
const badgeOf = (season: TitleSeason): TitlePart | "notAsked" | null => {
  const parts = new Set(season.episodes.map((episode) => episode.part));

  return WORST_FIRST.find((part) => parts.has(part)) ?? null;
};

/**
 * A show's seasons on its title page, specials first, one row each — for anime its cours, each named
 * with the catalogue's season and episodes it covers and its numbers from the first: a bar of its
 * episodes coloured by where each stands, how many are here, a badge for anything needing a look, and a switch to
 * follow it. A row opens onto its episodes. Where it was asked for, a switch in its header gets new
 * seasons as they come.
 *
 * @param seasons - The seasons.
 * @param isFollowing - Whether follow switches can be pressed right now.
 * @param onFollow - Told a season to follow or stop following.
 * @param followsNew - Whether new seasons are fetched as they come, or nothing where nobody asked.
 * @param onFollowsNew - Told whether they are to be.
 * @param onOpenFolder - Called with a folder to open in Files, from an episode's file.
 * @param onSearch - Called to search automatically for a season or one episode of it.
 * @param onInteractiveSearch - Called to search by hand for a season, in its packs, or an episode.
 * @param actionsOf - What can be done to a season, in a menu at the end of its row.
 * @param onOpenEpisode - Called with an episode pressed in a season's table, where episodes open.
 * @param openSeason - The season open, where somebody else keeps which one is.
 * @param onOpenSeason - Told a season was opened, or shut with nothing, where somebody else keeps it.
 */
const SeasonList = ({
  seasons,
  isFollowing = false,
  onFollow,
  followsNew = null,
  onFollowsNew,
  onOpenFolder,
  onSearch,
  onInteractiveSearch,
  actionsOf,
  onOpenEpisode,
  openSeason,
  onOpenSeason,
}: SeasonListProps) => {
  const [localOpen, setLocalOpen] = useState<number | null>(null);
  const open = openSeason === undefined ? localOpen : openSeason;
  const setOpen = onOpenSeason ?? setLocalOpen;
  const isCoursed = seasons.some((season) => season.span !== undefined);
  const isNamed = seasons.some(
    (season) =>
      (season.matchedTo !== null && season.matchedTo !== undefined) ||
      (season.name !== null &&
        season.name !== undefined &&
        season.name !== nameSeason(season.season)),
  );

  return (
    <Card
      title={
        isCoursed
          ? t("screens.adminArea.titlePage.seasonList.cours")
          : t("screens.seasonChooser.seasons")
      }
      padding="none"
      actions={
        followsNew === null ? null : (
          <span className="flex items-center gap-2.5">
            <span aria-hidden className="text-sm text-muted">
              {t("common.getNewSeasonsAsTheyCome")}
            </span>
            <Switch
              label={t("common.getNewSeasonsAsTheyCome")}
              hideLabel
              checked={followsNew}
              disabled={isFollowing}
              onCheckedChange={() => {
                onFollowsNew?.(!followsNew);
              }}
            />
          </span>
        )
      }
    >
      <ul className="flex flex-col divide-y divide-line">
        {seasons.map((season) => {
          const name = season.name ?? nameSeason(season.season);
          const span =
            season.span === undefined || season.span === null
              ? null
              : describeCourSpan(season.span);
          const matchedTo = season.matchedTo ?? null;
          const isOpen = open === season.season;
          const held = season.episodes.filter((episode) => episode.part === "library").length;
          const badge = badgeOf(season);
          const actions = actionsOf?.(season) ?? [];

          return (
            <li key={season.season} className="flex flex-col">
              <span className="flex flex-wrap items-center gap-4 py-3 ps-5 pe-3">
                <Button
                  variant="plain"
                  size="xs"
                  aria-expanded={isOpen}
                  tooltip={false}
                  morph={false}
                  aria-label={t(
                    isOpen
                      ? "screens.adminArea.mediaPanel.hideTheEpisodesInName"
                      : "screens.adminArea.mediaPanel.showTheEpisodesInName",
                    { name },
                  )}
                  onClick={() => {
                    setOpen(isOpen ? null : season.season);
                  }}
                  className={cn(
                    "flex h-auto shrink-0 items-center justify-start gap-2 text-start whitespace-normal [&>.v-btn-text]:contents",
                    isCoursed || isNamed ? "w-56" : "w-28",
                  )}
                >
                  <Icon
                    of={ChevronRightIcon}
                    size={14}
                    className={cn(
                      "transition-transform duration-[var(--duration-fast)] ease-[var(--ease-out)] motion-reduce:transition-none",
                      isOpen ? "rotate-90" : "",
                    )}
                  />
                  <span className="flex min-w-0 flex-col">
                    <span className="truncate text-sm font-medium text-text">{name}</span>
                    {span === null ? null : (
                      <span className="truncate text-xs tabular-nums text-muted">{span}</span>
                    )}
                    {matchedTo === null ? null : (
                      <span className="text-xs text-warning">
                        {t("screens.adminArea.titlePage.seasonList.filesAreFromName", {
                          name:
                            matchedTo.year === null
                              ? matchedTo.title
                              : `${matchedTo.title} (${matchedTo.year.toString()})`,
                        })}
                      </span>
                    )}
                  </span>
                </Button>

                <span
                  aria-hidden
                  className={cn(
                    "flex min-w-24 flex-1 overflow-hidden rounded-full",
                    season.episodes.length > EPISODES_SPACED_OUT ? "" : "gap-[3px]",
                  )}
                >
                  {season.episodes.map((episode) => (
                    <span
                      key={episode.episode}
                      className={cn("h-2 min-w-0 flex-1", TITLE_PART_LOOKS[episode.part].cell)}
                    />
                  ))}
                </span>

                <span className="w-16 shrink-0 text-end text-sm tabular-nums text-muted">
                  {t("screens.adminArea.titlePage.seasonList.heldOfTotal", {
                    held: held.toString(),
                    total: season.episodes.length.toString(),
                  })}
                </span>

                <span className="w-32 shrink-0">
                  {badge === null ? null : (
                    <Badge size="sm" tone={TITLE_PART_LOOKS[badge].tone}>
                      {TITLE_PART_LOOKS[badge].label}
                    </Badge>
                  )}
                </span>

                <SearchButtons
                  scope={{ season: season.season, episode: null }}
                  onSearch={onSearch}
                  onInteractiveSearch={onInteractiveSearch}
                />

                {onFollow === undefined ? null : (
                  <Switch
                    label={t("screens.adminArea.titlePage.seasonList.followName", { name })}
                    hideLabel
                    checked={season.isFollowed}
                    disabled={isFollowing}
                    onCheckedChange={() => {
                      onFollow(season, !season.isFollowed);
                    }}
                  />
                )}

                {actions.length === 0 ? null : (
                  <GroupedMenu
                    label={t("common.actionsForName", { name })}
                    groups={[{ items: actions }]}
                  />
                )}
              </span>

              {isOpen && season.episodes.length > 0 ? (
                <div className="border-t border-line">
                  <EpisodeTable
                    label={name}
                    season={season.season}
                    episodes={season.episodes}
                    {...(onOpenFolder === undefined ? {} : { onOpenFolder })}
                    {...(onSearch === undefined ? {} : { onSearch })}
                    {...(onInteractiveSearch === undefined ? {} : { onInteractiveSearch })}
                    {...(onOpenEpisode === undefined
                      ? {}
                      : {
                          onOpenEpisode: (episode: TitleEpisode) => {
                            onOpenEpisode(season, episode);
                          },
                        })}
                  />
                </div>
              ) : null}
            </li>
          );
        })}
      </ul>
    </Card>
  );
};

SeasonList.displayName = "SeasonList";

export { SeasonList };
