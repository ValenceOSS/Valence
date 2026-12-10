import { cn } from '@ValenceUI/cn';
import { PreviewButton } from '@ValenceScreens/components/PreviewButton/PreviewButton';
import { GROUP_LABEL } from '@ValenceUI/tokens/GROUP_LABEL';
import { formatDuration } from '@ValenceCore/functions/formatDuration';
import { say } from '@ValenceI18n/say';
import { HoverHighlight } from '@ValenceUI/HoverHighlight';
import { useSlidingHighlight } from '@ValenceUI/useSlidingHighlight';
import { trackRowColumns } from '@ValenceScreens/components/TrackList/trackRowColumns';
import { useStopsPreviewsOnLeaving } from '@ValenceClient/music/useStopsPreviewsOnLeaving';
import { SONG_SEPARATOR } from '@ValenceScreens/components/TrackList/SONG_SEPARATOR';
import type { AlbumTracksProps } from './AlbumTracks.types';

/**
 * The songs on an album somebody might ask for, in order, each with how long it runs and, where
 * Apple Music has one, a short preview played from a mark over its number, under one
 * highlight that slides between them, split by disc where there is more than one, and the label it came out on beneath them.
 *
 * @param tracks - The songs, in order.
 * @param label - The label it came out on, where it is known.
 */
const AlbumTracks = ({ tracks, label }: AlbumTracksProps) => {
  const discs = [...new Set(tracks.map((track) => track.disc))];
  const { containerRef, rect, follow, clear } = useSlidingHighlight();

  useStopsPreviewsOnLeaving();

  return (
    <div
      ref={containerRef}
      className="relative flex flex-col gap-3"
      onPointerMove={follow}
      onPointerLeave={clear}
    >
      <HoverHighlight rect={rect} radius="md" />
      {discs.map((disc) => (
        <div key={disc} className="flex flex-col gap-1">
          {discs.length < 2 ? null : (
            <p className={cn('px-3 pt-1', GROUP_LABEL)}>
              {say('screens.albumTracks.discNumber', { number: disc })}
            </p>
          )}
          <ul className="flex flex-col">
            {tracks
              .filter((track) => track.disc === disc)
              .map((track) => (
                <li
                  key={`${track.disc.toString()}:${track.number.toString()}:${track.title}`}
                  data-highlight
                  className={cn(
                    'group relative grid items-center gap-3 rounded-[0.875rem] px-3 py-2.5',
                    SONG_SEPARATOR,
                    trackRowColumns(false),
                  )}
                >
                  <span className="relative flex size-8 items-center justify-center text-sm tabular-nums text-text-muted">
                    {track.number}
                    <PreviewButton
                      src={track.previewUrl ?? null}
                      title={track.title}
                      over="number"
                    />
                  </span>
                  <span className="min-w-0 truncate text-[0.9375rem] font-medium text-text">
                    {track.title}
                  </span>
                  <span />
                  <span className="text-end text-sm tabular-nums text-text-muted">
                    {track.seconds === null ? '' : formatDuration(track.seconds)}
                  </span>
                  <span />
                </li>
              ))}
          </ul>
        </div>
      ))}

      {label === null ? null : <p className="px-3 pt-2 text-xs text-text-muted">{label}</p>}
    </div>
  );
};

AlbumTracks.displayName = 'AlbumTracks';

export { AlbumTracks };
