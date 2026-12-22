import { Search as SearchIcon } from '@keyline-icons/react';
import { Tv as EmptyTvIcon } from '@keyline-icons/react/fill';
import { EmptyState } from '@ValenceLabs/core/components/EmptyState/EmptyState';
import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Drawer } from '@ValenceLabs/core/components/Drawer/Drawer';
import { ErrorState } from '@ValenceLabs/core/components/ErrorState/ErrorState';
import { Input } from '@ValenceLabs/core/components/Input/Input';
import { ProgrammeGuide } from '@ValenceLabs/core/components/ProgrammeGuide/ProgrammeGuide';
import { Select } from '@ValenceLabs/core/components/Select/Select';
import { SelectGroup } from '@ValenceLabs/core/components/SelectGroup/SelectGroup';
import { SelectItem } from '@ValenceLabs/core/components/SelectItem/SelectItem';
import { Spinner } from '@ValenceLabs/core/components/Spinner/Spinner';
import { failed } from '@ValenceLabs/core/components/Toast/failed';
import { channelTagsOf } from '@ValenceClient/live/channelTagsOf';
import { liveChannelLogoUrl } from '@ValenceClient/live/liveChannelLogoUrl';
import { liveClockTime } from '@ValenceClient/live/liveClockTime';
import { useKeepLiveChannel } from '@ValenceClient/live/useKeepLiveChannel';
import { useIsWatchingKids } from '@ValenceClient/profiles/useIsWatchingKids';
import { NotOnAKidsProfile } from '@ValenceScreens/components/NotOnAKidsProfile/NotOnAKidsProfile';
import { narrowLiveChannels } from '@ValenceClient/live/narrowLiveChannels';
import { onNowAndNext } from '@ValenceClient/live/onNowAndNext';
import { LIVE_SHOWING } from '@ValenceClient/live/LIVE_SHOWING';
import { useLiveWindow } from '@ValenceClient/live/useLiveWindow';
import { liveQueries } from '@ValenceClient/query/liveQueries';
import { CatchUpList } from '@ValenceScreens/components/LiveTvPage/components/CatchUpList/CatchUpList';
import { LivePlayer } from '@ValenceScreens/components/LiveTvPage/components/LivePlayer/LivePlayer';
import { readLastChannel, saveLastChannel } from '@ValenceScreens/live/lastChannelPreference';
import { groupsOf } from '@ValenceClient/live/groupsOf';
import { say } from '@ValenceI18n/say';
import type { LiveHealth, LiveRecording } from '@ValenceContracts/schemas/LiveTv';

const { all: ALL, favourites: FAVOURITES, onAir: ON_AIR } = LIVE_SHOWING;

const UNAVAILABLE = new Set<LiveHealth>(['refused', 'gone', 'unreachable', 'notAStream']);

/**
 * Says a channel could not be kept as a favourite.
 */
const failedToKeep = () => {
  failed(say('screens.liveTvPage.thatCouldNotBeKept'));
};

/**
 * Live TV, filling the window: the channel playing across the top, with what is on it and what is
 * next over the picture, and below it the
 * guide of every channel over the next few hours, which can be searched loosely — `cb` finds CBBC,
 * best matches first — narrowed to favourites or to one group of channels, and from which any
 * channel is played. The channel last watched on this
 * device is chosen to begin with, or else the first favourite, or else the first channel, but waits
 * to be started rather than playing, so a page opened or reloaded takes none of a provider's streams
 * until somebody asks to watch. A channel whose provider keeps its earlier programmes has them in a
 * drawer opened from the player to catch up on, and choosing another channel goes back to live.
 * A kids' profile, which live TV is kept from, is told so calmly instead.
 */
const LiveTvPage = () => {
  const { from, until, now } = useLiveWindow();
  const query = liveQueries.guide(new Date(from).toISOString(), new Date(until).toISOString());
  const isKids = useIsWatchingKids();
  const guide = useQuery({ ...query, enabled: !isKids });
  const [chosenId, setChosenId] = useState<string | null>(readLastChannel);
  const [showing, setShowing] = useState<string>(ALL);
  const [search, setSearch] = useState('');
  const [isStarted, setIsStarted] = useState(false);
  const [isCatchingUp, setIsCatchingUp] = useState(false);
  const [caughtUp, setCaughtUp] = useState<{
    channelId: string;
    recording: LiveRecording;
  } | null>(null);

  const channels = guide.data?.channels ?? [];
  const chosen =
    channels.find((channel) => channel.id === chosenId) ??
    channels.find((channel) => channel.isFavourite) ??
    channels[0] ??
    null;
  const groups = [...new Set(channels.flatMap((channel) => groupsOf(channel.group)))].sort(
    (left, right) => left.localeCompare(right),
  );
  const shown = narrowLiveChannels(channels, showing, search);
  const { onNow, upNext } = onNowAndNext(guide.data?.programmes ?? [], chosen?.id ?? null, now);
  const recording =
    caughtUp !== null && caughtUp.channelId === chosen?.id ? caughtUp.recording : null;
  const toggleFavourite = useKeepLiveChannel(failedToKeep);
  const watchFromTheGuide = (channelId: string) => {
    setChosenId(channelId);
    saveLastChannel(channelId);
    setIsStarted(true);
  };

  if (isKids) {
    return <NotOnAKidsProfile />;
  }

  if (guide.isError) {
    return (
      <ErrorState
        size="page"
        title={say('common.thatCouldNotBeRead')}
        tryingAgain={guide.isFetching}
        onTryAgain={() => {
          void guide.refetch();
        }}
      />
    );
  }

  if (guide.isPending) {
    return <Spinner center="page" label={say('common.reading')} />;
  }

  if (chosen === null) {
    return (
      <EmptyState
        icon={EmptyTvIcon}
        size="page"
        title={say('screens.liveTvPage.noLiveChannelsYet')}
        detail={say('screens.liveTvPage.noChannelsAndHowToAddThem')}
      />
    );
  }

  return (
    <main className="flex h-[calc(100*var(--app-svh,1svh)-var(--nav-clearance))] min-h-[28rem] flex-col px-2 pb-2">
      <div className="flex min-h-0 flex-1 flex-col overflow-hidden rounded-[calc(40px*var(--round))] bg-raised">
        <h1 className="sr-only">{say('common.live')}</h1>
        <LivePlayer
          channel={chosen}
          onNow={onNow}
          upNext={upNext}
          now={now}
          onToggleFavourite={() => {
            toggleFavourite(chosen);
          }}
          recording={recording}
          isWaiting={!isStarted}
          onStart={() => {
            setIsStarted(true);
          }}
          {...(chosen.archiveDays === null
            ? {}
            : {
                onCatchUp: () => {
                  setIsCatchingUp(true);
                },
              })}
          className="aspect-auto h-[clamp(13rem,52%,44rem)] w-full shrink-0 rounded-none bg-raised"
        />

        <section
          aria-label={say('screens.liveTvPage.guide')}
          className="flex min-h-0 flex-1 flex-col"
        >
          <div className="flex shrink-0 items-center gap-2 px-3 pt-3 pb-0.5">
            <Input
              size="xs"
              shape="pill"
              icon={SearchIcon}
              className="w-56 flex-none"
              aria-label={say('screens.liveTvPage.findAChannel')}
              placeholder={say('screens.liveTvPage.findAChannel')}
              value={search}
              onValueChange={setSearch}
            />
            <Select
              size="xs"
              shape="pill"
              className="w-auto flex-none"
              aria-label={say('screens.liveTvPage.whichChannels')}
              value={showing}
              onValueChange={(next) => {
                setShowing(next ?? ALL);
              }}
            >
              <SelectItem value={ALL}>{say('screens.liveTvPage.allChannels')}</SelectItem>
              <SelectItem value={ON_AIR}>{say('screens.liveTvPage.onAirNow')}</SelectItem>
              <SelectItem value={FAVOURITES}>{say('common.favourites')}</SelectItem>
              {groups.length === 0 ? null : (
                <SelectGroup label={say('screens.liveTvPage.groups')}>
                  {groups.map((group) => (
                    <SelectItem key={group} value={group}>
                      {group}
                    </SelectItem>
                  ))}
                </SelectGroup>
              )}
            </Select>
          </div>
          {shown.length === 0 ? (
            <p className="flex flex-1 items-center justify-center p-10 text-center text-sm text-muted">
              {showing === FAVOURITES
                ? say('screens.liveTvPage.noFavouritesYet')
                : say('common.nothingHereMatchesThat')}
            </p>
          ) : (
            <ProgrammeGuide
              label={say('screens.liveTvPage.guide')}
              channels={shown.map((channel) => ({
                id: channel.id,
                name: channelTagsOf(channel.name).name,
                logo: channel.hasLogo ? liveChannelLogoUrl(channel.id) : null,
                isUnavailable: channel.health !== null && UNAVAILABLE.has(channel.health),
              }))}
              programmes={guide.data.programmes.map((programme) => ({
                id: `${programme.channelId}-${programme.startsAt}`,
                channelId: programme.channelId,
                title: programme.title,
                startsAt: Date.parse(programme.startsAt),
                endsAt: Date.parse(programme.endsAt),
              }))}
              from={from}
              until={until}
              now={now}
              playingId={isStarted ? chosen.id : null}
              onChoose={watchFromTheGuide}
              timeOf={(at) => liveClockTime(new Date(at).toISOString())}
              timeLeftLabel={(minutes) => say('screens.liveTvPage.minutesLeft', { minutes })}
              watchLabel={(name) => say('screens.liveTvPage.watchName', { name })}
              noGuideLabel={say('screens.liveTvPage.liveNowNoGuide')}
              nowLabel={say('screens.liveTvPage.now')}
              className="min-h-0 flex-1"
            />
          )}
        </section>
      </div>

      {chosen.archiveDays === null ? null : (
        <Drawer open={isCatchingUp} onOpenChange={setIsCatchingUp}>
          <div className="p-6">
            <CatchUpList
              channel={chosen}
              now={now}
              playing={recording}
              onPlay={(next) => {
                setCaughtUp({ channelId: chosen.id, recording: next });
                setIsStarted(true);
                setIsCatchingUp(false);
              }}
              onBackToLive={() => {
                setCaughtUp(null);
                setIsCatchingUp(false);
              }}
            />
          </div>
        </Drawer>
      )}
    </main>
  );
};

LiveTvPage.displayName = 'LiveTvPage';

export { LiveTvPage };
