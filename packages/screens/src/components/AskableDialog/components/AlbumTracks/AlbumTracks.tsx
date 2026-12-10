import { Clock as ClockIcon } from '@keyline-icons/react';
import { cn } from '@ValenceUI/cn';
import { Button } from '@ValenceUI/Button';
import { Icon } from '@ValenceUI/Icon';
import { PreviewButton } from '@ValenceScreens/components/PreviewButton/PreviewButton';
import { GROUP_LABEL } from '@ValenceUI/tokens/GROUP_LABEL';
import { formatDuration } from '@ValenceCore/functions/formatDuration';
import { say } from '@ValenceI18n/say';
import { HoverHighlight } from '@ValenceUI/HoverHighlight';
import { useSlidingHighlight } from '@ValenceUI/useSlidingHighlight';
import { trackRowColumns } from '@ValenceScreens/components/TrackList/trackRowColumns';
import { useStopsPreviewsOnLeaving } from '@ValenceClient/music/useStopsPreviewsOnLeaving';
import { SONG_SEPARATOR } from '@ValenceScreens/components/TrackList/SONG_SEPARATOR';
import { TRACK_HEADING } from '@ValenceScreens/components/TrackList/TRACK_HEADING';
import type { AlbumTracksProps } from './AlbumTracks.types';

/**
 * The songs on an album somebody might ask for, laid out as an album of the library's own lays out
 * its songs: named columns above them, each song's number, title, who it is by and how long it
 * runs, under one highlight that slides between them, split by disc where there is more than one,
 * and the label it came out on beneath them. Where Apple Music has a preview of a song, a mark over
 * its number plays it.
 *
 * @param tracks - The songs, in order.
 * @param label - The label it came out on, where it is known.
 * @param artist - Who the album is by, named under each song, where it is known.
 * @param onArtist - Opens who it is by, where pressing their name may.
 */
const AlbumTracks = ({ tracks, label, artist = null, onArtist }: AlbumTracksProps) => {
  const discs = [...new Set(tracks.map((track) => track.disc))];
  const columns = trackRowColumns(false);
  const { containerRef, rect, follow, clear } = useSlidingHighlight();

  useStopsPreviewsOnLeaving();

  return (
    <div ref={containerRef} className="relative" onPointerMove={follow} onPointerLeave={clear}>
      <div aria-hidden className={cn(TRACK_HEADING, columns)}>
        <span className="flex size-8 items-center justify-center">#</span>
        <span>{say('common.title')}</span>
        <span />
        <span className="flex justify-end">
          <Icon of={ClockIcon} size={14} />
        </span>
        <span />
      </div>

      <HoverHighlight rect={rect} radius="md" />

      {discs.map((disc) => (
        <div key={disc} className="flex flex-col">
          {discs.length < 2 ? null : (
            <p className={cn('px-3 pb-1 pt-3', GROUP_LABEL)}>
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
                    'group relative grid items-center gap-3 rounded-[0.875rem] px-3 py-2',
                    SONG_SEPARATOR,
                    columns,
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
                  <span className="flex min-w-0 flex-col">
                    <span className="truncate text-[0.9375rem] font-medium text-text">
                      {track.title}
                    </span>
                    {artist === null ? null : (
                      <span className="truncate text-[0.8125rem] text-text-muted">
                        {onArtist === undefined ? (
                          artist
                        ) : (
                          <Button
                            variant="subtle"
                            size="none"
                            hasTooltip={false}
                            onClick={onArtist}
                          >
                            {artist}
                          </Button>
                        )}
                      </span>
                    )}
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

      {label === null ? null : <p className="px-3 pt-4 text-xs text-text-muted">{label}</p>}
    </div>
  );
};

AlbumTracks.displayName = 'AlbumTracks';

export { AlbumTracks };
