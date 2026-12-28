import { ListMusic as QueueIcon, X as XIcon } from '@keyline-icons/react';
import { Sparkle as SparkleFilledIcon } from '@keyline-icons/react/fill';
import { useEffect, useRef, useState } from 'react';
import { Reorder } from 'motion/react';
import { Button } from '@ValenceLabs/core/components/Button/Button';
import { VirtualGrid } from '@ValenceLabs/core/components/VirtualGrid/VirtualGrid';
import { Icon } from '@ValenceLabs/core/components/Icon/Icon';
import { HoverHighlight } from '@ValenceLabs/core/components/HoverHighlight/HoverHighlight';
import { EmptyState } from '@ValenceLabs/core/components/EmptyState/EmptyState';
import { useSlidingHighlight } from '@ValenceLabs/core/functions/useSlidingHighlight';
import { albumArtworkUrl } from '@ValenceClient/music/fetchMusic';
import { upcomingIn } from '@ValenceClient/music/playQueue';
import { MusicArtwork } from '@ValenceScreens/components/MusicArtwork/MusicArtwork';
import { useMusicPlayer } from '@ValenceClient/music/useMusicPlayer';
import type { MusicTrack } from '@ValenceContracts/schemas/Music';
import { say } from '@ValenceI18n/say';

const LONG_QUEUE = 150;
const ONE_ACROSS = 100_000;
const ROW_HEIGHT = 60;

/**
 * One song in the queue: its cover, its name and who it is by, marked where smart shuffle mixed it
 * in from the library rather than it being chosen.
 *
 * @param props - The song, whether it is the one playing, and whether smart shuffle picked it.
 * @param props.track - The song.
 * @param props.isCurrent - Whether it is playing.
 * @param props.isPick - Whether smart shuffle mixed it in.
 * @returns The row's contents.
 */
const QueuedSong = ({
  track,
  isCurrent,
  isPick,
}: {
  track: MusicTrack;
  isCurrent: boolean;
  isPick: boolean;
}) => (
  <span className="flex min-w-0 items-center gap-3">
    <MusicArtwork
      src={track.album.hasArtwork ? albumArtworkUrl(track.album.id) : null}
      label={track.album.title}
      className="size-11"
    />
    <span className="flex min-w-0 flex-col text-start">
      <span
        className={`truncate text-sm ${isCurrent ? 'font-semibold text-text' : 'font-medium text-text'}`}
      >
        {track.title}
      </span>
      <span className="flex min-w-0 items-center gap-1 text-xs text-muted">
        {isPick ? (
          <span className="flex shrink-0 items-center gap-0.5 text-accent">
            <Icon of={SparkleFilledIcon} size={10} />
            {say('screens.musicPage.queuePanel.smartShuffle')}
          </span>
        ) : null}
        <span className="truncate">{track.artists.map((artist) => artist.name).join(', ')}</span>
      </span>
    </span>
  </span>
);

QueuedSong.displayName = 'QueuedSong';

/**
 * What is playing and what plays after it, in the order it will play — shuffled order where the
 * queue is shuffled, with the songs smart shuffle mixed in marked. Pressing a song further down plays it now; the cross beside one takes it out,
 * and dragging one to another place changes the order it plays in. A long queue draws only the songs
 * near the screen, and is not dragged.
 */
const QueuePanel = () => {
  const { state, player } = useMusicPlayer();
  const { queue, current } = state;
  const { containerRef, rect, follow, clear } = useSlidingHighlight();
  const upcoming = queue === null ? [] : upcomingIn(queue);
  const places = upcoming.map((entry) => entry.at);
  const placesKey = places.join(',');
  const [order, setOrder] = useState<number[]>(places);
  const draggedRef = useRef<number | null>(null);
  const isLong = upcoming.length > LONG_QUEUE;

  useEffect(() => {
    setOrder(placesKey === '' ? [] : placesKey.split(',').map(Number));
  }, [placesKey]);

  if (queue === null || current === null) {
    return (
      <EmptyState
        icon={QueueIcon}
        title={say('screens.musicPage.queuePanel.nothingQueued')}
        detail={say('screens.musicPage.queuePanel.playSomethingAndWhatComesNext')}
      />
    );
  }

  const rowOf = (at: number, track: MusicTrack) => (
    <>
      <Button
        variant="plain"
        morph={false}
        aria-label={say('common.playTitleNow', { title: track.title })}
        tooltip={false}
        className="h-auto min-w-0 flex-1 justify-start p-0 text-start [&>.v-btn-text]:contents"
        onClick={() => {
          player.jumpTo(at);
        }}
      >
        <QueuedSong track={track} isCurrent={false} isPick={queue.picks.includes(track.id)} />
      </Button>
      <Button
        variant="ghost"
        size="xs"
        label={say('screens.musicPage.queuePanel.takeTitleOutOfTheQueue', {
          title: track.title,
        })}
        className="opacity-0 group-hover:opacity-100 focus-visible:opacity-100"
        onClick={() => {
          player.removeFromQueue(at);
        }}
        icon={XIcon}
      />
    </>
  );

  return (
    <div className="flex flex-col gap-5">
      <section aria-label={say('common.nowPlaying')} className="flex flex-col gap-2">
        <h3 className="px-2 text-xs font-semibold text-muted">{say('common.nowPlaying')}</h3>
        <div className="rounded-tile bg-wash p-2">
          <QueuedSong track={current} isCurrent isPick={queue.picks.includes(current.id)} />
        </div>
      </section>

      <section aria-label={say('common.nextUp')} className="flex flex-col gap-2">
        <h3 className="px-2 text-xs font-semibold text-muted">
          {queue.source === null
            ? say('common.nextUp')
            : say('common.nextFromName', { name: queue.source.name })}
        </h3>

        {upcoming.length === 0 ? (
          <p className="px-2 text-sm text-muted">
            {queue.repeat === 'all'
              ? say('common.theQueueStartsAgainAfterThis')
              : say('common.nothingAfterThis')}
          </p>
        ) : (
          <div
            ref={containerRef}
            className="relative"
            onPointerMove={follow}
            onPointerLeave={clear}
          >
            <HoverHighlight rect={rect} />

            {isLong ? (
              <VirtualGrid
                label={say('common.nextUp')}
                count={upcoming.length}
                leastCardWidth={ONE_ACROSS}
                rowHeight={ROW_HEIGHT}
                gap={0}
              >
                {(index) => {
                  const entry = upcoming[index];

                  return entry === undefined ? null : (
                    <div
                      key={entry.at}
                      role="listitem"
                      data-highlight
                      className="group flex items-center justify-between gap-2 rounded-tile p-2"
                    >
                      {rowOf(entry.at, entry.track)}
                    </div>
                  );
                }}
              </VirtualGrid>
            ) : (
              <Reorder.Group
                as="ol"
                axis="y"
                values={order}
                onReorder={setOrder}
                className="relative flex flex-col"
              >
                {order.map((at) => {
                  const track = upcoming.find((entry) => entry.at === at)?.track;

                  if (track === undefined) {
                    return null;
                  }

                  return (
                    <Reorder.Item
                      key={at}
                      as="li"
                      value={at}
                      data-highlight
                      className="group flex cursor-grab items-center justify-between gap-2 rounded-tile p-2 active:cursor-grabbing"
                      onDragStart={() => {
                        draggedRef.current = at;
                      }}
                      onDragEnd={() => {
                        const from = draggedRef.current;

                        draggedRef.current = null;

                        if (from === null) {
                          return;
                        }

                        player.moveInQueue(from, queue.at + 1 + order.indexOf(from));
                      }}
                    >
                      {rowOf(at, track)}
                    </Reorder.Item>
                  );
                })}
              </Reorder.Group>
            )}
          </div>
        )}
      </section>
    </div>
  );
};

QueuePanel.displayName = 'QueuePanel';

export { QueuePanel };
