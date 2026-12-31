import {
  Maximize,
  Minimize,
  RotateCcw10s,
  RotateCw10s,
  Volume,
  VolumeOff,
} from "@keyline-icons/react";
import { Pause, Play } from "@keyline-icons/react/fill";
import { Button } from "@ValenceLabs/core/components/Button/Button";
import { MEDIA_PLAYER_TIMES } from "@ValenceLabs/core/components/MediaPlayer/MEDIA_PLAYER_TIMES";
import { playTime } from "@ValenceLabs/core/components/MediaPlayer/playTime";
import { Progress } from "@ValenceLabs/core/components/Progress/Progress";
import { minutesLeft } from "@ValenceLabs/core/components/ProgrammeGuide/minutesLeft";
import { Slider } from "@ValenceLabs/core/components/Slider/Slider";
import { cn } from "@ValenceLabs/core/functions/cn";
import { MEDIA_PLAYER_LABELS } from "@ValenceLabs/core/components/MediaPlayerControls/MEDIA_PLAYER_LABELS";
import { JUMP_KEYS } from "@ValenceLabs/core/components/MediaPlayerControls/JUMP_KEYS";
import type { MediaPlayerControlsProps } from "@ValenceLabs/core/components/MediaPlayerControls/MediaPlayerControls.types";

/** The bar along a player's foot: where it is and a way through it, marked at each chapter and shaded over stretches such as the intro, then play, a jump either way, the sound, the time, the chapter and full screen, with the caller's own controls before full screen. */
const MediaPlayerControls = ({
  isShown = true,
  isPlaying,
  isLive = false,
  live = null,
  liveDetail,
  isDisabled = false,
  position,
  duration,
  volume,
  isMuted,
  isFullScreen,
  isShowingRemaining = false,
  chapters = [],
  stretches = [],
  preview,
  jump = MEDIA_PLAYER_TIMES.jump,
  actions,
  onTogglePlay,
  onSeek,
  onScrub,
  onJump,
  onVolumeChange,
  onToggleMute,
  onToggleFullScreen,
  onToggleRemaining,
  labels,
  timeLeftLabel = (minutes) => `${minutes.toString()} min left`,
  timeOf = playTime,
  className,
}: MediaPlayerControlsProps) => {
  const said = { ...MEDIA_PLAYER_LABELS, ...labels };
  const chapter = chapters.findLast((one) => one.start <= position);

  return (
    <div
      className={cn(
        "absolute inset-x-0 bottom-0 z-10 flex flex-col gap-1 px-4 pt-14 pb-3 [background:var(--player-scrim)] [transition:opacity_0.2s_cubic-bezier(0.23,1,0.32,1)] group-data-resting/player:opacity-0 motion-reduce:transition-none",
        isShown ? "" : "invisible",
        className,
      )}
    >
      {isLive ? (
        <div className="flex h-8 items-center gap-3 px-2">
          <span className="inline-flex shrink-0 items-center gap-1.5 text-xs font-semibold tracking-wider uppercase">
            <span
              aria-hidden="true"
              className="size-1.5 rounded-full bg-error [corner-shape:round] motion-safe:animate-pulse"
            />
            {said.live}
          </span>
          {live === null ? (
            <span className="min-w-0 flex-1 truncate text-sm text-(--player-ink-soft) tabular-nums">
              {liveDetail}
            </span>
          ) : (
            <>
              <Progress
                label={said.programme}
                value={Math.min(Math.max(live.now - live.startsAt, 0), live.endsAt - live.startsAt)}
                max={Math.max(live.endsAt - live.startsAt, 1)}
                thin
                full
                className="min-w-0 flex-1"
              />
              <span className="shrink-0 text-sm text-(--player-ink-soft) tabular-nums">
                {timeLeftLabel(minutesLeft(live.now, live.endsAt))}
              </span>
            </>
          )}
        </div>
      ) : (
        <div
          role="presentation"
          onKeyDownCapture={(event) => {
            const by = JUMP_KEYS[event.key];

            if (onJump === undefined || by === undefined) {
              return;
            }

            event.preventDefault();
            event.stopPropagation();
            onJump(by * jump);
          }}
        >
          <Slider
            aria-label={said.seek}
            tone="overlay"
            disabled={isDisabled}
            min={0}
            max={Math.max(duration, 1)}
            step={1}
            value={Math.min(position, Math.max(duration, 1))}
            valueLabel={timeOf}
            {...(preview === undefined ? {} : { renderPreview: preview })}
            notches={chapters.map((one) => one.start)}
            stretches={stretches}
            onValueChange={onScrub ?? onSeek}
            {...(onScrub === undefined ? {} : { onValueCommit: onSeek })}
            className="px-2"
          />
        </div>
      )}

      <div className="flex items-center gap-0.5 sm:gap-1">
        <Button
          variant="ghost"
          size="lg"
          shape="pill"
          icon={isPlaying ? Pause : Play}
          label={isPlaying ? said.pause : said.play}
          disabled={isDisabled}
          onClick={onTogglePlay}
        />
        {isLive ? null : (
          <>
            <Button
              variant="ghost"
              size="lg"
              shape="pill"
              icon={RotateCcw10s}
              disabled={isDisabled}
              label={said.back}
              onClick={() => {
                if (onJump === undefined) {
                  onSeek(Math.max(position - jump, 0));
                } else {
                  onJump(-jump);
                }
              }}
            />
            <Button
              variant="ghost"
              size="lg"
              shape="pill"
              icon={RotateCw10s}
              disabled={isDisabled}
              label={said.ahead}
              onClick={() => {
                if (onJump === undefined) {
                  onSeek(Math.min(position + jump, duration || position + jump));
                } else {
                  onJump(jump);
                }
              }}
            />
          </>
        )}
        <div className="group/volume hidden items-center sm:flex">
          <Button
            variant="ghost"
            size="lg"
            shape="pill"
            icon={isMuted || volume === 0 ? VolumeOff : Volume}
            label={isMuted ? said.unmute : said.mute}
            onClick={onToggleMute}
          />
          <div className="grid grid-cols-[0fr] opacity-0 [transition:grid-template-columns_0.2s_cubic-bezier(0.23,1,0.32,1),opacity_0.2s_cubic-bezier(0.23,1,0.32,1)] group-focus-within/volume:grid-cols-[1fr] group-focus-within/volume:opacity-100 group-hover/volume:grid-cols-[1fr] group-hover/volume:opacity-100 motion-reduce:transition-none">
            <div className="min-w-0 overflow-hidden">
              <Slider
                aria-label={said.volume}
                tone="overlay"
                slim
                min={0}
                max={1}
                step={0.05}
                value={isMuted ? 0 : volume}
                valueLabel={(level) => `${Math.round(level * 100).toString()}%`}
                onValueChange={onVolumeChange}
                className="w-24 px-2"
              />
            </div>
          </div>
        </div>
        {isLive ? null : (
          <Button
            variant="ghost"
            size="sm"
            shape="pill"
            morph={false}
            tooltip={false}
            aria-label={isShowingRemaining ? said.showPlayed : said.showRemaining}
            onClick={onToggleRemaining}
            className="shrink-0 text-[0.8125rem] font-medium tabular-nums"
          >
            {isShowingRemaining ? `-${timeOf(Math.max(duration - position, 0))}` : timeOf(position)}
            <span className="text-(--player-ink-soft)">&nbsp;/ {timeOf(duration)}</span>
          </Button>
        )}
        {chapter === undefined ? null : (
          <span className="hidden min-w-0 truncate ps-2 text-[0.8125rem] text-(--player-ink-soft) sm:block">
            {chapter.title}
          </span>
        )}
        <span className="flex-1" />
        {actions}
        <Button
          variant="ghost"
          size="lg"
          shape="pill"
          icon={isFullScreen ? Minimize : Maximize}
          label={isFullScreen ? said.leaveFullScreen : said.fullScreen}
          onClick={onToggleFullScreen}
        />
      </div>
    </div>
  );
};
MediaPlayerControls.displayName = "MediaPlayerControls";

export { MediaPlayerControls };
