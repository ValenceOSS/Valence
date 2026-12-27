import { LikeTrackButton } from '@ValenceScreens/components/LikeTrackButton/LikeTrackButton';
import {
  LaptopSmartphone as DevicesIcon,
  ListMusic as QueueIcon,
  Mic as MicIcon,
  MoreHorizontal as MoreHorizontalIcon,
  Users as UsersIcon,
  Volume as VolumeIcon,
  VolumeLow as VolumeLowIcon,
  VolumeX as VolumeXIcon,
} from '@keyline-icons/react';
import {
  LaptopSmartphone as DevicesFilledIcon,
  ListMusic as QueueFilledIcon,
  Mic as MicFilledIcon,
  Users as UsersFilledIcon,
} from '@keyline-icons/react/fill';
import { useQuery } from '@tanstack/react-query';
import { AnimatePresence, motion, useReducedMotionConfig } from 'motion/react';
import { Button } from '@ValenceLabs/core/components/Button/Button';
import { Icon } from '@ValenceLabs/core/components/Icon/Icon';
import { ButtonMenu } from '@ValenceLabs/core/components/ButtonMenu/ButtonMenu';
import { DropdownGroup } from '@ValenceLabs/core/components/DropdownGroup/DropdownGroup';
import { DropdownRadioGroup } from '@ValenceLabs/core/components/DropdownRadioGroup/DropdownRadioGroup';
import { DropdownRadioItem } from '@ValenceLabs/core/components/DropdownRadioItem/DropdownRadioItem';
import { GroupedMenu } from '@ValenceScreens/components/GroupedMenu/GroupedMenu';
import { Slider } from '@ValenceLabs/core/components/Slider/Slider';
import { easeOut } from '@ValenceLabs/core/animations/easeOut';
import { fadeVariants } from '@ValenceLabs/core/animations/fadeVariants';
import { revealTransition } from '@ValenceLabs/core/animations/revealTransition';
import { spring } from '@ValenceLabs/core/animations/spring';
import { stillTransition } from '@ValenceLabs/core/animations/stillTransition';
import { AUDIO_QUALITIES, AudioQualitySchema } from '@ValenceContracts/schemas/Music';
import { albumArtworkUrl } from '@ValenceClient/music/fetchMusic';
import { profileQueries } from '@ValenceClient/query/profileQueries';
import { MusicArtwork } from '@ValenceScreens/components/MusicArtwork/MusicArtwork';
import { MusicMiniPlayer } from '@ValenceScreens/components/MusicMiniPlayer/MusicMiniPlayer';
import { setMusicImmersive, useMusicImmersive } from '@ValenceScreens/music/musicImmersive';
import { keepBarRoom } from '@ValenceScreens/music/keepBarRoom';
import { useKeepEpisodeProgress } from '@ValenceClient/podcasts/useKeepEpisodeProgress';
import { StationHeart } from '@ValenceScreens/components/StationHeart/StationHeart';
import { setMusicPanel, useMusicPanel } from '@ValenceScreens/music/musicPanel';
import { useListeningParty } from '@ValenceClient/party/listeningParty';
import { theMusicPlayer } from '@ValenceClient/music/theMusicPlayer';
import { useMusicNavigation } from '@ValenceScreens/music/useMusicNavigation';
import { useMusicPlayer } from '@ValenceClient/music/useMusicPlayer';
import { useAudiobookInFront } from '@ValenceScreens/listening/useAudiobookInFront';
import { useMusicSession } from '@ValenceScreens/music/useMusicSession';
import { useDiscordMusicPresence } from '@ValenceScreens/playback/useDiscordMusicPresence';
import { idleWhatIsPlaying } from '@ValenceScreens/music/idleWhatIsPlaying';
import { useWhatIsPlaying } from '@ValenceClient/music/useWhatIsPlaying';
import { describeAudioQuality } from '@ValenceClient/music/describeAudioQuality';
import { crossfadeChoices } from '@ValenceClient/music/crossfadeChoices';
import { levellingChoices } from '@ValenceClient/music/levellingChoices';
import { usePlace } from '@ValenceScreens/navigation/usePlace';
import type { MusicPanel } from '@ValenceScreens/music/musicPanel';
import type { Variants } from 'motion/react';
import type { NowPlayingBarProps } from './NowPlayingBar.types';
import { BarButton } from '@ValenceScreens/components/BarButton/BarButton';
import { MusicTransport } from '@ValenceScreens/components/MusicTransport/MusicTransport';
import { say } from '@ValenceI18n/say';
import { DEFAULT_DISCORD_PRESENCE } from '@ValenceContracts/schemas/DiscordPresence';

const TRACK_SHIFT = 6;

const TRACK_CHANGES: Variants = {
  hidden: { opacity: 0, y: TRACK_SHIFT },
  shown: { opacity: 1, y: 0, transition: { duration: 0.2, ease: easeOut } },
  gone: { opacity: 0, y: -TRACK_SHIFT, transition: { duration: 0.12, ease: easeOut } },
};

const TRACK_FADES: Variants = {
  hidden: { opacity: 0 },
  shown: { opacity: 1, transition: stillTransition },
  gone: { opacity: 0, transition: stillTransition },
};

const ARRIVING: Variants = {
  hidden: { opacity: 0, y: '120%' },
  shown: { opacity: 1, y: 0 },
  gone: { opacity: 0, y: '120%' },
};

/**
 * The player across the foot of the music section, on the same footing as the page above it rather
 * than over it: what is playing, the buttons that drive it with how far through it is beneath them, and the way to its lyrics, the queue and the
 * other devices it could be playing on.
 *
 * It rises into place when the music starts and sinks away when it stops, a new song rises in where
 * the last one was, and its cover grows into the immersive view when pressed. It steps aside while the immersive view is open, which carries
 * controls of its own. While this device is controlling
 * another, everything here drives that one instead, and a band along the foot says which — the
 * one thing it would be alarming not to know when pressing pause does nothing to the speakers in
 * front of you. Shuffle and repeat are there but switched off for a queue whose order means
 * something.
 *
 * In somebody else's listening party the song and where it has got to are the host's, so skipping,
 * pausing and moving through the song are handed to them — unless they have let everybody — while
 * the volume stays with whoever is listening. A listener whose browser would not start the music
 * on its own can still press play to join in.
 *
 * @param player - The player to drive, which is the window's own unless a test says otherwise.
 */
const NowPlayingBar = ({ player: given }: NowPlayingBarProps) => {
  const { state, player } = useMusicPlayer(given ?? theMusicPlayer(), { followsPosition: true });
  const playing = useWhatIsPlaying(state);
  const { open } = useMusicNavigation();
  const { place, go } = usePlace();
  const panel = useMusicPanel();
  const listening = useListeningParty();
  const isImmersive = useMusicImmersive();
  const prefersReducedMotion = useReducedMotionConfig();
  const isStill = prefersReducedMotion === true;
  const arriving = revealTransition(prefersReducedMotion, 'heavy');
  const whoIsWatching = useQuery(profileQueries.watching());
  const isBookInFront = useAudiobookInFront();

  useMusicSession(state, player);
  useKeepEpisodeProgress(state);

  useDiscordMusicPresence({
    playing,
    isAllowed: whoIsWatching.data?.showsWhatIamWatching ?? false,
    settings: whoIsWatching.data?.discordPresence ?? DEFAULT_DISCORD_PRESENCE,
    party:
      listening === null ? null : { id: listening.party.id, size: listening.party.members.length },
  });

  const isIdle = playing === null;
  const isFollowing = listening !== null && !listening.mayChoose;

  if (isImmersive || isBookInFront || (isIdle && place.section !== 'music')) {
    return <AnimatePresence>{null}</AnimatePresence>;
  }

  if (!isIdle && place.section !== 'music') {
    return (
      <MusicMiniPlayer
        shown={playing}
        onOpen={() => {
          go({ section: 'music' });
        }}
        onTogglePlay={() => {
          if (isFollowing) {
            listening.send({
              kind: playing.isPlaying ? 'pause' : 'play',
              atSeconds: playing.positionSeconds,
            });

            return;
          }

          if (playing.isPlaying) {
            player.pause();
          } else {
            player.resume();
          }
        }}
        onClose={
          isFollowing
            ? null
            : () => {
                player.stop();
              }
        }
      />
    );
  }

  const shown = playing ?? idleWhatIsPlaying(state.volume);

  const volume = state.isMuted ? 0 : shown.volume;

  const togglePanel = (wanted: Exclude<MusicPanel, null>) => {
    const isOpen = panel === wanted && place.section === 'music';

    setMusicPanel(isOpen ? null : wanted);

    if (!isOpen && place.section !== 'music') {
      go({ section: 'music' });
    }
  };

  return (
    <AnimatePresence>
      <motion.div
        key="bar"
        ref={(bar: HTMLDivElement | null) => (bar === null ? undefined : keepBarRoom(bar))}
        variants={isStill ? fadeVariants : ARRIVING}
        initial="hidden"
        animate="shown"
        exit="gone"
        transition={arriving}
        className="fixed inset-x-0 bottom-0 z-40 bg-raised pb-[env(safe-area-inset-bottom,0px)]"
      >
        <section aria-label={say('common.nowPlaying')} className="relative text-text">
          <div className="flex flex-col">
            <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 px-3 py-2 sm:px-4 lg:grid-cols-[minmax(0,1fr)_minmax(20rem,1.6fr)_minmax(0,1fr)]">
              <div className="relative flex min-w-0 items-center gap-3">
                <AnimatePresence mode="popLayout" initial={false}>
                  <motion.div
                    key={shown.trackId}
                    variants={prefersReducedMotion === true ? TRACK_FADES : TRACK_CHANGES}
                    initial="hidden"
                    animate="shown"
                    exit="gone"
                    className="flex min-w-0 items-center gap-3"
                  >
                    <Button
                      variant="plain"
                      morph={false}
                      aria-label={say('screens.nowPlayingBar.openTheImmersiveView')}
                      tooltip={false}
                      disabled={isIdle}
                      className="h-auto shrink-0 p-0 [&>.v-btn-text]:contents"
                      onClick={() => {
                        setMusicImmersive(true);
                      }}
                    >
                      <MusicArtwork
                        src={
                          shown.artworkUrl ??
                          (shown.hasArtwork ? albumArtworkUrl(shown.albumId) : null)
                        }
                        label={shown.albumTitle ?? shown.title}
                        {...(isIdle ? {} : { travelsAs: 'now-playing' })}
                        className="size-12"
                      />
                    </Button>

                    <div className="flex min-w-0 flex-col">
                      <span className="truncate text-sm font-semibold text-text">
                        {shown.title}
                      </span>
                      <span className="flex min-w-0 gap-1 truncate text-xs text-muted">
                        {shown.artists.map((artist, at) => {
                          const { id } = artist;

                          return (
                            <span key={`${artist.name}-${at.toString()}`} className="truncate">
                              {id === null ? (
                                artist.name
                              ) : (
                                <Button
                                  variant="plain"
                                  morph={false}
                                  tooltip={false}
                                  className="h-auto p-0 font-normal text-muted [font-size:inherit] pointer-fine:hover:underline"
                                  onClick={() => {
                                    open({ kind: 'artist', id });
                                  }}
                                >
                                  {artist.name}
                                </Button>
                              )}
                              {at < shown.artists.length - 1 ? ',' : ''}
                            </span>
                          );
                        })}
                      </span>
                    </div>
                  </motion.div>
                </AnimatePresence>

                {shown.isEpisode === true ? null : shown.live === undefined ||
                  shown.live === null ? (
                  <LikeTrackButton
                    trackId={shown.trackId}
                    title={shown.title}
                    isDisabled={isIdle}
                    className="hidden shrink-0 sm:inline-flex"
                  />
                ) : (
                  <StationHeart
                    station={shown.live.station}
                    className="hidden shrink-0 sm:inline-flex"
                  />
                )}
              </div>

              <div className="col-span-2 mx-auto w-full max-w-[42rem] lg:col-span-1">
                <MusicTransport state={state} shown={shown} player={player} isIdle={isIdle} />
              </div>

              <GroupedMenu
                label={say('screens.nowPlayingBar.moreMusicControls')}
                className="lg:hidden"
                icon={MoreHorizontalIcon}
                groups={[
                  {
                    items: [
                      {
                        id: 'lyrics',
                        label: say('common.lyrics'),
                        icon: MicFilledIcon,
                        isDisabled: isIdle,
                        onChoose: () => {
                          togglePanel('lyrics');
                        },
                      },
                      {
                        id: 'queue',
                        label: say('common.queue'),
                        icon: QueueFilledIcon,
                        onChoose: () => {
                          togglePanel('queue');
                        },
                      },
                      {
                        id: 'party',
                        label: say('common.listeningParty'),
                        icon: UsersFilledIcon,
                        onChoose: () => {
                          togglePanel('party');
                        },
                      },
                      {
                        id: 'devices',
                        label: say('common.playOnAnotherDevice'),
                        icon: DevicesFilledIcon,
                        onChoose: () => {
                          togglePanel('devices');
                        },
                      },
                      {
                        id: 'mute',
                        label: state.isMuted ? say('common.unmute') : say('common.mute'),
                        icon: volume === 0 ? VolumeXIcon : VolumeIcon,
                        keepsOpen: true,
                        onChoose: () => {
                          player.toggleMute();
                        },
                      },
                    ],
                  },
                ]}
              />

              <div className="hidden items-center justify-end gap-1 lg:flex">
                <BarButton
                  label={say('common.lyrics')}
                  glyph={MicIcon}
                  litGlyph={MicFilledIcon}
                  isLit={panel === 'lyrics'}
                  isDisabled={isIdle}
                  onClick={() => {
                    togglePanel('lyrics');
                  }}
                />

                <BarButton
                  label={say('common.queue')}
                  glyph={QueueIcon}
                  litGlyph={QueueFilledIcon}
                  isLit={panel === 'queue'}
                  onClick={() => {
                    togglePanel('queue');
                  }}
                />

                <BarButton
                  label={say('common.listeningParty')}
                  glyph={UsersIcon}
                  litGlyph={UsersFilledIcon}
                  isLit={panel === 'party' || listening !== null}
                  onClick={() => {
                    togglePanel('party');
                  }}
                />

                <BarButton
                  label={say('common.playOnAnotherDevice')}
                  glyph={DevicesIcon}
                  litGlyph={DevicesFilledIcon}
                  isLit={panel === 'devices' || shown.remote !== null}
                  onClick={() => {
                    togglePanel('devices');
                  }}
                />

                <Button
                  variant="ghost"
                  size="sm"
                  aria-label={say('screens.nowPlayingBar.streamingQuality')}
                  tooltip={false}
                  morph={false}
                  className="shrink-0 px-1.5 text-[0.6875rem] font-semibold uppercase tracking-wide text-muted"
                >
                  {describeAudioQuality(state.playingQuality ?? state.quality, state.current).label}
                  <ButtonMenu align="end">
                    <DropdownGroup label={say('common.quality')}>
                      <DropdownRadioGroup
                        value={state.quality}
                        onValueChange={(id: string) => {
                          const chosen = AudioQualitySchema.safeParse(id);

                          if (chosen.success) {
                            player.setQuality(chosen.data);
                          }
                        }}
                      >
                        {AUDIO_QUALITIES.map((quality) => {
                          const { label, detail } = describeAudioQuality(quality, state.current);

                          return (
                            <DropdownRadioItem key={quality} value={quality} detail={detail}>
                              {label}
                            </DropdownRadioItem>
                          );
                        })}
                      </DropdownRadioGroup>
                    </DropdownGroup>
                    <DropdownGroup label={say('client.music.levellingChoices.volumeLevelling')}>
                      <DropdownRadioGroup
                        value={state.levelling}
                        onValueChange={(id: string) => {
                          const chosen = levellingChoices().find((choice) => choice.id === id);

                          if (chosen !== undefined) {
                            player.setLevelling(chosen.id);
                          }
                        }}
                      >
                        {levellingChoices().map((choice) => (
                          <DropdownRadioItem
                            key={choice.id}
                            value={choice.id}
                            detail={choice.detail}
                          >
                            {choice.label}
                          </DropdownRadioItem>
                        ))}
                      </DropdownRadioGroup>
                    </DropdownGroup>
                    <DropdownGroup label={say('client.music.crossfadeChoices.crossfade')}>
                      <DropdownRadioGroup
                        value={state.crossfadeSeconds.toString()}
                        onValueChange={(id: string) => {
                          player.setCrossfade(Number(id));
                        }}
                      >
                        {crossfadeChoices().map((choice) => (
                          <DropdownRadioItem
                            key={choice.seconds}
                            value={choice.seconds.toString()}
                            detail={choice.detail}
                          >
                            {choice.label}
                          </DropdownRadioItem>
                        ))}
                      </DropdownRadioGroup>
                    </DropdownGroup>
                  </ButtonMenu>
                </Button>

                <BarButton
                  label={state.isMuted ? say('common.unmute') : say('common.mute')}
                  glyph={volume === 0 ? VolumeXIcon : volume < 0.5 ? VolumeLowIcon : VolumeIcon}
                  onClick={() => {
                    player.toggleMute();
                  }}
                />

                <Slider
                  aria-label={say('common.volume')}
                  slim
                  value={Math.round(volume * 100)}
                  max={100}
                  step={1}
                  valueLabel={(value) => `${value.toString()}%`}
                  className="w-20 shrink-0 xl:w-24"
                  onValueChange={(value) => {
                    player.setVolume(value / 100);
                  }}
                />
              </div>
            </div>

            <AnimatePresence initial={false}>
              {listening === null ? null : (
                <motion.div
                  key="party"
                  initial={{ height: 0 }}
                  animate={{ height: 'auto' }}
                  exit={{ height: 0 }}
                  transition={isStill ? stillTransition : spring}
                  className="overflow-hidden"
                >
                  <div className="flex items-center justify-end gap-2 bg-on-scrim px-4 py-1 text-xs font-semibold text-shade">
                    <Icon of={UsersIcon} size={14} />
                    {isFollowing
                      ? listening.hostName === null
                        ? say('screens.nowPlayingBar.listeningAlongWithTheHost')
                        : say('screens.nowPlayingBar.listeningAlongWithHostName', {
                            hostName: listening.hostName,
                          })
                      : say('screens.nowPlayingBar.hostingAListeningPartyLengthHere', {
                          length: listening.party.members.length.toString(),
                        })}
                  </div>
                </motion.div>
              )}
              {shown.remote === null ? null : (
                <motion.div
                  key="remote"
                  initial={{ height: 0 }}
                  animate={{ height: 'auto' }}
                  exit={{ height: 0 }}
                  transition={isStill ? stillTransition : spring}
                  className="overflow-hidden"
                >
                  <div className="flex items-center justify-end gap-2 bg-on-scrim px-4 py-1 text-xs font-semibold text-shade">
                    <Icon of={DevicesIcon} size={14} />
                    {say('common.playingOnLabel', { label: shown.remote.label })}
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </section>
      </motion.div>
    </AnimatePresence>
  );
};

NowPlayingBar.displayName = 'NowPlayingBar';

export { NowPlayingBar };
