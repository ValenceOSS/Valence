import { Pause as PauseFilledIcon, Play as PlayFilledIcon } from "@keyline-icons/react/fill";
import { Button } from "@ValenceLabs/core/components/Button/Button";
import { cn } from "@ValenceLabs/core/functions/cn";
import { Icon } from "@ValenceLabs/core/components/Icon/Icon";
import { usePreview } from "@ValenceClient/music/usePreview";
import { t } from "@ValenceI18n/t";
import type { CSSProperties } from "react";
import type { PreviewButtonProps } from "@ValenceScreens/components/PreviewButton/PreviewButton.types";

const RING =
  "absolute inset-0 rounded-full [mask:radial-gradient(farthest-side,transparent_calc(100%-1.5px),#000_calc(100%-1.5px))]";

const RING_EDGE = { cover: "size-[1.875rem]", number: "size-[1.625rem]" } as const;

const OVER = {
  cover: "absolute inset-0 rounded-[inherit] bg-scrim/60 text-on-scrim",
  number: "absolute inset-0 m-auto size-8 rounded-full bg-raised text-text shadow-(--shadow-raise)",
} as const;

const SHOWN = "opacity-100 scale-100";

const HIDDEN = "opacity-0 scale-90";

const RING_MOVES =
  "transition-[opacity,transform] duration-200 ease-(--ease-out) motion-reduce:transition-opacity";

const RING_FILLS =
  "[transition:opacity_200ms_var(--ease-out),transform_200ms_var(--ease-out),--preview-turn_260ms_linear] motion-reduce:[transition:opacity_200ms_var(--ease-out)] [background:conic-gradient(currentColor_calc(var(--preview-turn)*1turn),transparent_0)]";

const PLAY_BALANCED = "translate-x-[7%]";

const MARK =
  "absolute transition-[opacity,transform] duration-150 ease-(--ease-out) motion-reduce:transition-opacity";

/**
 * A song's preview, played in place of the music from a mark laid over its cover or its number, as
 * a song's own play mark is: it fades in gently while a pointer rests on the song's row or focus is
 * in it and stays while the preview plays. The play mark sits a little right of the middle, where
 * its weight looks centred. Pressed, the mark gives a little; playing, it turns from play
 * to pause and a ring grows round it and sweeps round as the preview plays. Nothing is drawn where
 * the song has no preview, leaving the cover or number as it was.
 *
 * @param src - Where the preview plays from, or nothing.
 * @param title - The song, for anybody who cannot see the mark.
 * @param over - Whether it lies over the song's cover or its number.
 */
const PreviewButton = ({ src, title, over }: PreviewButtonProps) => {
  const preview = usePreview(src);

  if (!preview.isAvailable) {
    return null;
  }

  const played: CSSProperties & Record<"--preview-turn", number> = {
    "--preview-turn": preview.isPlaying ? preview.progress : 0,
  };

  return (
    <Button
      variant="plain"
      morph={false}
      tooltip={false}
      shape={over === "number" ? "pill" : undefined}
      aria-label={
        preview.isPlaying
          ? t("screens.previewButton.stopThePreviewOf", { title })
          : t("screens.previewButton.playAPreviewOf", { title })
      }
      className={cn(
        "group/preview h-auto min-h-0 p-0 transition-opacity duration-200 ease-[ease]",
        OVER[over],
        preview.isPlaying
          ? "opacity-100"
          : "opacity-0 pointer-fine:group-hover:opacity-100 group-has-focus-visible:opacity-100",
      )}
      onClick={(event) => {
        event.stopPropagation();
        preview.toggle();
      }}
    >
      <span
        className={cn(
          "relative flex items-center justify-center transition-transform duration-100 ease-(--ease-out) group-active/preview:scale-[0.92] motion-reduce:transition-none",
          RING_EDGE[over],
        )}
      >
        <span
          aria-hidden
          className={cn(
            RING,
            RING_MOVES,
            "bg-current",
            preview.isPlaying ? "opacity-25 scale-100" : HIDDEN,
          )}
        />
        <span
          aria-hidden
          data-testid="preview-ring"
          className={cn(RING, RING_FILLS, preview.isPlaying ? SHOWN : HIDDEN)}
          style={played}
        />
        <Icon
          of={PlayFilledIcon}
          size={10}
          className={cn(MARK, PLAY_BALANCED, preview.isPlaying ? HIDDEN : SHOWN)}
        />
        <Icon
          of={PauseFilledIcon}
          size={10}
          className={cn(MARK, preview.isPlaying ? SHOWN : HIDDEN)}
        />
      </span>
    </Button>
  );
};

PreviewButton.displayName = "PreviewButton";

export { PreviewButton };
