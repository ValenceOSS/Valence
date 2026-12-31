import { Icon } from "@ValenceLabs/core/components/Icon/Icon";
import { artworkUrl } from "@ValenceClient/library/artworkUrl";
import {
  Info as InfoIcon,
  Check as CheckIcon,
  CircleCheck as CircleCheckIcon,
} from "@keyline-icons/react";
import {
  CircleCheck as CircleCheckFilledIcon,
  Play as PlayFilledIcon,
} from "@keyline-icons/react/fill";
import { Button } from "@ValenceLabs/core/components/Button/Button";
import { ButtonGroup } from "@ValenceLabs/core/components/ButtonGroup/ButtonGroup";
import { Progress } from "@ValenceLabs/core/components/Progress/Progress";
import { formatDuration } from "@ValenceCore/functions/formatDuration";
import type { EpisodeRowProps } from "@ValenceScreens/components/ShowDialog/components/EpisodeRow/EpisodeRow.types";
import { t } from "@ValenceI18n/t";
import { numberedEpisodeTitle } from "@ValenceCore/functions/numberedEpisodeTitle";

/**
 * One episode in a list of them: its number, its name, how long it runs, what it is about, and how
 * far through it this viewer is.
 *
 * @param episode - The episode to draw.
 * @param onPlay - Told to start it, and where from.
 * @param onInspect - Told to open the page about it.
 * @param onMarkWatched - Told to mark it watched, or unwatched again where it already is.
 * @param watchedFraction - How far through it this viewer is.
 * @param resumeSeconds - Where they left it.
 * @param airs - When it aired, in words, where the catalogue dates it.
 */
const EpisodeRow = ({
  episode,
  onPlay,
  onInspect,
  onMarkWatched,
  watchedFraction,
  resumeSeconds,
  airs,
}: EpisodeRowProps) => (
  <div
    data-episode={episode.id}
    className="group/episode relative flex flex-wrap items-center gap-x-3 gap-y-2 py-3"
  >
    <div className="relative flex min-w-[min(100%,24rem)] flex-1 basis-96 items-center gap-4 text-start">
      <Button
        variant="plain"
        morph={false}
        tooltip={false}
        aria-label={
          resumeSeconds === undefined
            ? t("common.playTitle", { title: episode.title })
            : t("common.resumeTitleFromResumeSeconds", {
                title: episode.title,
                resumeSeconds: formatDuration(resumeSeconds),
              })
        }
        onClick={() => {
          onPlay(episode, resumeSeconds ?? 0);
        }}
        className="absolute inset-0 rounded-[calc(20px*var(--round))]"
      />

      <span className="pointer-events-none flex w-28 shrink-0 flex-col gap-1.5 sm:w-36">
        <span className="relative aspect-video w-full overflow-hidden rounded-[calc(20px*var(--round))] bg-wash ring-1 ring-border">
          {!episode.hasBackdrop ? null : (
            <img
              src={artworkUrl(episode.id, "backdrop", { size: "small" })}
              alt=""
              loading="lazy"
              className="h-full w-full object-cover"
            />
          )}

          <span className="absolute inset-0 flex items-center justify-center bg-void/40 opacity-0 transition-opacity group-hover/episode:opacity-100">
            <Icon of={PlayFilledIcon} size={20} tone="scrim" />
          </span>

          {watchedFraction === undefined || watchedFraction < 1 ? null : (
            <span
              role="img"
              aria-label={t("common.watched")}
              className="absolute bottom-1.5 end-1.5 flex size-5 items-center justify-center rounded-full bg-success text-surface"
            >
              <Icon of={CheckIcon} size={12} />
            </span>
          )}
        </span>

        {watchedFraction === undefined || watchedFraction <= 0 || watchedFraction >= 1 ? null : (
          <Progress
            thin
            full
            value={watchedFraction}
            max={1}
            label={t("ui.watchedBar.valueWatched", {
              value: Math.round(watchedFraction * 100).toString(),
            })}
          />
        )}
      </span>

      <span className="pointer-events-none flex min-w-0 flex-col gap-1">
        <span className="truncate text-sm font-medium text-text">
          {numberedEpisodeTitle(episode.title, episode.episodeNumber, episode.episodeNumberEnd)}
        </span>
        <span className="text-xs text-muted">
          {formatDuration(episode.durationSeconds)}
          {airs === undefined || airs === "" ? "" : ` · ${airs}`}
          {resumeSeconds === undefined
            ? ""
            : ` · ${t("common.durationIn", { duration: formatDuration(resumeSeconds) })}`}
        </span>
      </span>
    </div>

    {onMarkWatched === undefined && onInspect === undefined ? null : (
      <span className="relative ms-auto flex shrink-0 items-center">
        <ButtonGroup label={t("common.aboutTitle", { title: episode.title })}>
          {onMarkWatched === undefined ? null : (
            <Button
              variant={(watchedFraction ?? 0) >= 1 ? "secondary" : "primary"}
              icon={(watchedFraction ?? 0) >= 1 ? CircleCheckFilledIcon : CircleCheckIcon}
              label={
                (watchedFraction ?? 0) >= 1
                  ? t("common.markTitleAsUnwatched", { title: episode.title })
                  : t("common.markTitleAsWatched", { title: episode.title })
              }
              pressed={(watchedFraction ?? 0) >= 1}
              onClick={() => {
                onMarkWatched(episode, (watchedFraction ?? 0) < 1);
              }}
            />
          )}

          {onInspect === undefined ? null : (
            <Button
              variant="secondary"
              icon={InfoIcon}
              label={t("common.aboutTitle", { title: episode.title })}
              onClick={() => {
                onInspect(episode);
              }}
            />
          )}
        </ButtonGroup>
      </span>
    )}
  </div>
);

EpisodeRow.displayName = "EpisodeRow";

export { EpisodeRow };
