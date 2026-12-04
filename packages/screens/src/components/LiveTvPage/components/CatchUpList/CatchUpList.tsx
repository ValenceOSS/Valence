import { useQuery } from '@tanstack/react-query';
import { Button } from '@ValenceUI/Button';
import { CouldNotRead } from '@ValenceUI/CouldNotRead';
import { PanelCard } from '@ValenceUI/PanelCard';
import { Spinner } from '@ValenceUI/Spinner';
import { cn } from '@ValenceUI/cn';
import { groupRecordingsByDay } from '@ValenceClient/live/groupRecordingsByDay';
import { liveClockTime } from '@ValenceClient/live/liveClockTime';
import { liveQueries } from '@ValenceClient/query/liveQueries';
import { say } from '@ValenceI18n/say';
import type { CatchUpListProps } from './CatchUpList.types';

/**
 * A channel's earlier programmes that its provider keeps, newest first and grouped by the day they
 * were on, any of which plays from its start in the player above. The one playing is marked, and
 * "Back to live" returns to the channel as it is now.
 *
 * @param channel - The channel, which keeps an archive.
 * @param now - The time now, in milliseconds.
 * @param playing - The programme being caught up on, or nothing while the channel plays live.
 * @param onPlay - Told which programme to play.
 * @param onBackToLive - Told to play the channel live again.
 */
const CatchUpList = ({ channel, now, playing, onPlay, onBackToLive }: CatchUpListProps) => {
  const recordings = useQuery(liveQueries.recordings(channel.id));

  return (
    <PanelCard
      title={say('screens.liveTvPage.catchUp')}
      actions={
        playing === null ? null : (
          <Button variant="secondary" size="sm" onClick={onBackToLive}>
            {say('screens.liveTvPage.backToLive')}
          </Button>
        )
      }
    >
      {recordings.isError ? (
        <CouldNotRead
          said={say('common.thatCouldNotBeRead')}
          isTryingAgain={recordings.isFetching}
          onTryAgain={() => {
            void recordings.refetch();
          }}
        />
      ) : recordings.isPending ? (
        <Spinner isCentered size="sm" label={say('common.reading')} />
      ) : recordings.data.length === 0 ? (
        <p className="py-6 text-center text-sm text-text-muted">
          {say('screens.liveTvPage.nothingToCatchUpOnYet')}
        </p>
      ) : (
        <div className="flex max-h-80 flex-col gap-4 overflow-y-auto">
          {groupRecordingsByDay(recordings.data, now).map((group) => (
            <section key={group.day} className="flex flex-col gap-1">
              <h3 className="px-2 text-xs font-medium text-text-muted">{group.day}</h3>
              {group.recordings.map((recording) => {
                const isPlaying = playing?.startsAt === recording.startsAt;

                return (
                  <Button
                    key={recording.startsAt}
                    variant="row"
                    size="none"
                    aria-current={isPlaying ? 'true' : undefined}
                    className={cn(
                      'items-start gap-3 px-3 py-2 text-sm font-normal',
                      isPlaying ? 'bg-[var(--surface-hover)]' : null,
                    )}
                    onClick={() => {
                      onPlay(recording);
                    }}
                  >
                    <span className="shrink-0 tabular-nums text-text-muted">
                      {`${liveClockTime(recording.startsAt)} – ${liveClockTime(recording.endsAt)}`}
                    </span>
                    <span className="flex min-w-0 flex-col gap-0.5">
                      <span className="truncate text-text">{recording.title}</span>
                      {recording.description === null ? null : (
                        <span className="line-clamp-2 whitespace-normal text-xs text-text-muted">
                          {recording.description}
                        </span>
                      )}
                    </span>
                  </Button>
                );
              })}
            </section>
          ))}
        </div>
      )}
    </PanelCard>
  );
};

CatchUpList.displayName = 'CatchUpList';

export { CatchUpList };
