import { ArrowLeft } from "@keyline-icons/react";
import { Button } from "@ValenceLabs/core/components/Button/Button";
import { cn } from "@ValenceLabs/core/functions/cn";
import type { MediaPlayerHeadingProps } from "@ValenceLabs/core/components/MediaPlayerHeading/MediaPlayerHeading.types";

/** What is playing, across the top of a player: a way back, the title and a line under it, a notice such as its age rating, and anything more at the end; it fades while the player rests. */
const MediaPlayerHeading = ({
  label,
  detail,
  notice,
  actions,
  onClose,
  closeLabel = "Back",
  isHidden = false,
  className,
}: MediaPlayerHeadingProps) => (
  <div
    hidden={isHidden}
    className={cn(
      "pointer-events-none absolute inset-x-0 top-0 z-10 flex items-start gap-3 px-4 pt-4 pb-12 [background:var(--player-scrim-top)] [transition:opacity_0.2s_cubic-bezier(0.23,1,0.32,1)] group-data-resting/player:opacity-0 motion-reduce:transition-none",
      className,
    )}
  >
    {onClose === undefined ? null : (
      <Button
        variant="ghost"
        size="lg"
        shape="pill"
        icon={ArrowLeft}
        label={closeLabel}
        onClick={onClose}
        className="pointer-events-auto shrink-0"
      />
    )}
    <div
      className={cn("flex min-w-0 flex-1 flex-col", onClose === undefined ? "ps-2 pt-1" : "pt-1.5")}
    >
      <h2 className="truncate text-lg leading-6 font-semibold">{label}</h2>
      {detail === undefined ? null : (
        <p className="truncate text-sm text-(--player-ink-soft)">{detail}</p>
      )}
      {notice === undefined ? null : <div className="mt-3">{notice}</div>}
    </div>
    {actions === undefined ? null : (
      <div className="pointer-events-auto flex shrink-0 items-center gap-1">{actions}</div>
    )}
  </div>
);
MediaPlayerHeading.displayName = "MediaPlayerHeading";

export { MediaPlayerHeading };
