import { formatDuration } from "@ValenceCore/functions/formatDuration";
import { TrickplayFrame } from "@ValenceScreens/components/VideoPlayer/components/TrickplayFrame/TrickplayFrame";
import { thumbnailAt } from "@ValenceClient/playback/fetchTrickplay";
import { nameOfSegment } from "@ValenceClient/playback/nameOfSegment";
import type { TrickplayPreviewProps } from "@ValenceScreens/components/VideoPlayer/components/TrickplayPreview/TrickplayPreview.types";

const WIDE = { width: 16, height: 9 } as const;

/**
 * Shows where the pointer is while somebody scrubs, with the frame there if there is one. The frame
 * comes from the sprite sheet built when the item was scanned — one image holding every thumbnail,
 * so the right frame is found by offsetting the background rather than by fetching anything.
 *
 * The time is always shown and the frame is not. Sheets are built in the background, and a position
 * part-way through a sheet still being written has no thumbnail; neither takes the time away with
 * it, since the time never needs a sheet. An empty frame of the right size keeps the panel from
 * changing shape as sheets arrive.
 *
 * The marked stretch the pointer is over, an intro or the credits, is named beside the time, in the
 * colour it is shaded on the timeline.
 *
 * @param trickplay - The sheet and how its frames are arranged, or nothing where none is built yet.
 * @param seconds - Where the pointer is.
 * @param segment - The marked stretch the pointer is over, where it is over one.
 */
const TrickplayPreview = ({ trickplay, seconds, segment = null }: TrickplayPreviewProps) => {
  const thumbnail = trickplay === null ? null : thumbnailAt(trickplay.thumbnails, seconds);

  return (
    <figure className="mb-3 flex flex-col items-center gap-2">
      {thumbnail === null ? null : (
        <div
          className="grid place-items-center overflow-hidden rounded-lg bg-shade shadow-[var(--shadow-overlay)] ring-1 ring-on-scrim/20 [&_[role=img]]:rounded-none"
          style={{
            width: `${Math.max(thumbnail.width, (thumbnail.height * WIDE.width) / WIDE.height).toString()}px`,
            aspectRatio: `${WIDE.width.toString()} / ${WIDE.height.toString()}`,
          }}
        >
          <TrickplayFrame trickplay={trickplay} seconds={seconds} />
        </div>
      )}

      <figcaption
        data-slot="film-text"
        className="text-sm font-semibold tabular-nums text-on-scrim"
      >
        {formatDuration(seconds)}
        {segment === null ? null : (
          <>
            <span aria-hidden className="px-1.5 text-on-scrim/60">
              ·
            </span>
            <span className="text-warning">{nameOfSegment(segment.kind)}</span>
          </>
        )}
      </figcaption>
    </figure>
  );
};

TrickplayPreview.displayName = "TrickplayPreview";

export { TrickplayPreview };
