import { useQuery } from "@tanstack/react-query";
import { Button } from "@ValenceLabs/core/components/Button/Button";
import { ErrorState } from "@ValenceLabs/core/components/ErrorState/ErrorState";
import { Section } from "@ValenceLabs/core/components/Section/Section";
import { Spinner } from "@ValenceLabs/core/components/Spinner/Spinner";
import { groupRecordingsByDay } from "@ValenceClient/live/groupRecordingsByDay";
import { liveClockTime } from "@ValenceClient/live/liveClockTime";
import { liveQueries } from "@ValenceClient/query/liveQueries";
import { t } from "@ValenceI18n/t";
import type { CatchUpListProps } from "@ValenceScreens/components/LiveTvPage/components/CatchUpList/CatchUpList.types";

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
    <Section
      title={t("screens.liveTvPage.catchUp")}
      size="quiet"
      actions={
        playing === null ? null : (
          <Button variant="secondary" size="sm" shape="pill" onClick={onBackToLive}>
            {t("screens.liveTvPage.backToLive")}
          </Button>
        )
      }
    >
      {recordings.isError ? (
        <ErrorState
          size="compact"
          title={t("common.thatCouldNotBeRead")}
          tryingAgain={recordings.isFetching}
          onTryAgain={() => {
            void recordings.refetch();
          }}
        />
      ) : recordings.isPending ? (
        <Spinner size="sm" center="area" label={t("common.reading")} />
      ) : recordings.data.length === 0 ? (
        <p className="py-6 text-center text-sm text-muted">
          {t("screens.liveTvPage.nothingToCatchUpOnYet")}
        </p>
      ) : (
        <div className="flex max-h-80 flex-col gap-4 overflow-y-auto [scrollbar-width:thin]">
          {groupRecordingsByDay(recordings.data, now).map((group) => (
            <section key={group.day} className="flex flex-col gap-1">
              <h3 className="px-3 text-xs font-medium text-muted">{group.day}</h3>
              {group.recordings.map((recording) => {
                const isPlaying = playing?.startsAt === recording.startsAt;

                return (
                  <Button
                    key={recording.startsAt}
                    variant="ghost"
                    pressed={isPlaying}
                    aria-current={isPlaying ? "true" : undefined}
                    className="h-auto items-start justify-start gap-3 rounded-[calc(24px*var(--round))] px-3 py-2 text-start text-sm font-normal"
                    onClick={() => {
                      onPlay(recording);
                    }}
                  >
                    <span className="shrink-0 text-muted tabular-nums">
                      {`${liveClockTime(recording.startsAt)} – ${liveClockTime(recording.endsAt)}`}
                    </span>
                    <span className="flex min-w-0 flex-col gap-0.5">
                      <span className="truncate text-text">{recording.title}</span>
                      {recording.description === null ? null : (
                        <span className="line-clamp-2 text-xs whitespace-normal text-muted">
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
    </Section>
  );
};

CatchUpList.displayName = "CatchUpList";

export { CatchUpList };
