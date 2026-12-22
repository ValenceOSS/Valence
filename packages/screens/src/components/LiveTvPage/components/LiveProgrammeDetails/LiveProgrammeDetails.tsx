import { ChannelTags } from '@ValenceScreens/components/LiveTvPage/components/ChannelTags/ChannelTags';
import { channelTagsOf } from '@ValenceClient/live/channelTagsOf';
import { groupRecordingsByDay } from '@ValenceClient/live/groupRecordingsByDay';
import { liveClockTime } from '@ValenceClient/live/liveClockTime';
import { say } from '@ValenceI18n/say';
import type { LiveProgrammeDetailsProps } from './LiveProgrammeDetails.types';

/**
 * What is playing on a live channel, beside its player: the channel with what is known of its
 * stream, the programme's title and what it is about, and what follows it; or, for an earlier
 * programme being caught up on, the day and the hours it was on.
 *
 * @param channel - The channel.
 * @param onNow - What is on it now, where the guide knows.
 * @param upNext - What follows, where the guide knows.
 * @param now - The time now, in milliseconds.
 * @param hasProxy - Whether streams this server is refused are tried through a proxy too.
 * @param recording - The earlier programme being caught up on, or nothing while it plays live.
 */
const LiveProgrammeDetails = ({
  channel,
  onNow,
  upNext,
  now,
  hasProxy = false,
  recording = null,
}: LiveProgrammeDetailsProps) => {
  const shown = recording ?? onNow;
  const name = channelTagsOf(channel.name).name;

  return (
    <div className="flex min-w-0 flex-col gap-1.5">
      <span className="flex min-w-0 flex-wrap items-center gap-2 text-sm text-muted">
        <span className="truncate">{name}</span>
        <ChannelTags channel={channel} hasProxy={hasProxy} />
      </span>
      <h1 className="text-2xl leading-tight font-semibold text-balance text-text">
        {shown?.title ?? name}
      </h1>
      {recording === null ? (
        onNow === null ? null : (
          <span className="text-sm text-muted tabular-nums">
            {`${liveClockTime(onNow.startsAt)} – ${liveClockTime(onNow.endsAt)}`}
          </span>
        )
      ) : (
        <span className="text-sm text-muted">
          {say('screens.liveTvPage.dayStartToEnd', {
            day: groupRecordingsByDay([recording], now)[0]?.day ?? '',
            start: liveClockTime(recording.startsAt),
            end: liveClockTime(recording.endsAt),
          })}
        </span>
      )}
      {shown === null || shown.description === null ? null : (
        <p className="line-clamp-4 text-sm text-muted">{shown.description}</p>
      )}
      {upNext === null || recording !== null ? null : (
        <span className="mt-1 text-sm text-muted">
          {say('screens.liveTvPage.nextTimeTitle', {
            time: liveClockTime(upNext.startsAt),
            title: upNext.title,
          })}
        </span>
      )}
    </div>
  );
};

LiveProgrammeDetails.displayName = 'LiveProgrammeDetails';

export { LiveProgrammeDetails };
