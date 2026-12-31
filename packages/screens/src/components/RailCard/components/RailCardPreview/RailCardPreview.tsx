import { MediaPreview } from "@ValenceScreens/components/MediaPreview/MediaPreview";
import { cn } from "@ValenceLabs/core/functions/cn";
import { useEffect, useRef } from "react";
import type { RailCardPreviewProps } from "@ValenceScreens/components/RailCard/components/RailCardPreview/RailCardPreview.types";

const STILL_FADES_MS = 700;

const MARK_STAYS_PLAYING_MS = 500;

const MARK_FADES_MS = 320;

/**
 * What plays in an opened card's picture: the title's preview, under the still it opened from,
 * which fades once the preview is playing, and its logo, which stays a moment longer.
 *
 * @param mediaId - The title whose preview plays.
 * @param durationSeconds - How long the title runs, which places the preview within it.
 * @param backdropUrl - The wide picture shown until the preview starts.
 * @param stillUrl - The picture the card opened from, laid over the preview.
 * @param coversOpening - Whether that picture covers the opening, rather than waiting unseen.
 * @param logoUrl - The title's logo, drawn over the picture.
 */
const RailCardPreview = ({
  mediaId,
  durationSeconds,
  backdropUrl,
  stillUrl,
  coversOpening,
  logoUrl,
}: RailCardPreviewProps) => {
  const stillRef = useRef<HTMLImageElement>(null);
  const markRef = useRef<HTMLSpanElement>(null);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(
    () => () => {
      if (timerRef.current !== null) {
        clearTimeout(timerRef.current);
      }
    },
    [],
  );

  return (
    <>
      <MediaPreview
        mediaId={mediaId}
        backdropUrl={backdropUrl}
        durationSeconds={durationSeconds}
        settleMilliseconds={0}
        fills
        onPlayingChange={(playing) => {
          if (timerRef.current !== null) {
            clearTimeout(timerRef.current);
            timerRef.current = null;
          }

          if (!playing) {
            return;
          }

          if (coversOpening) {
            stillRef.current?.animate([{ opacity: 1 }, { opacity: 0 }], {
              duration: STILL_FADES_MS,
              fill: "forwards",
            });
          }

          timerRef.current = setTimeout(() => {
            timerRef.current = null;
            markRef.current?.animate([{ opacity: 1 }, { opacity: 0 }], {
              duration: MARK_FADES_MS,
              easing: "ease-out",
              fill: "forwards",
            });
          }, MARK_STAYS_PLAYING_MS);
        }}
      />

      {stillUrl === undefined ? null : (
        <img
          ref={stillRef}
          src={stillUrl}
          alt=""
          aria-hidden="true"
          className={cn("absolute inset-0 size-full object-cover", !coversOpening && "opacity-0")}
        />
      )}

      {logoUrl === undefined ? null : (
        <span ref={markRef} aria-hidden="true" className="absolute inset-0">
          <span className="absolute inset-0 bg-linear-to-tr from-void/70 via-void/10 to-transparent" />
          <img
            src={logoUrl}
            alt=""
            className="absolute bottom-[14%] start-[6%] max-h-[40%] max-w-[55%] object-contain object-left-bottom drop-shadow-lg"
          />
        </span>
      )}
    </>
  );
};

RailCardPreview.displayName = "RailCardPreview";

export { RailCardPreview };
