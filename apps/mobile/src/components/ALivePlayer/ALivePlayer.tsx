import {
  ChevronDown,
  ChevronUp,
  History,
  Pause,
  PictureInPicture,
  Play,
  Star,
  X,
} from '@keyline-icons/react-native/fill';
import { useEvent, useEventListener } from 'expo';
import { useVideoPlayer, VideoView } from 'expo-video';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Animated, Linking, Modal, StyleSheet, Text, View } from 'react-native';
import { SafeAreaProvider, useSafeAreaInsets } from 'react-native-safe-area-context';
import { AirPlayButton } from '@ValenceMobile/components/AirPlayButton/AirPlayButton';
import { Button } from '@ValenceMobile/components/Button/Button';
import { Icon } from '@ValenceMobile/components/Icon/Icon';
import { PLAYER_LOOK } from '@ValenceMobile/components/Watching/PLAYER_LOOK';
import { APlayerCircle } from '@ValenceMobile/components/Watching/components/APlayerCircle/APlayerCircle';
import { APlayerCapsule } from '@ValenceMobile/components/Watching/components/APlayerCapsule/APlayerCapsule';
import { onThisServer } from '@ValenceMobile/platform/onThisServer';
import { theCookiesThisPhoneHolds } from '@ValenceMobile/platform/theCookiesThisPhoneHolds';
import { settleTheOrientation } from '@ValenceMobile/platform/settleTheOrientation';
import { whenNoSheetIsLeaving } from '@ValenceMobile/components/ABottomSheet/whenNoSheetIsLeaving';
import { FONTS } from '@ValenceNative/theme/FONTS';
import { channelTagsOf } from '@ValenceClient/live/channelTagsOf';
import { liveClockTime } from '@ValenceClient/live/liveClockTime';
import { groupRecordingsByDay } from '@ValenceClient/live/groupRecordingsByDay';
import { watchLiveChannel } from '@ValenceClient/live/watchLiveChannel';
import { watchLiveRecording } from '@ValenceClient/live/watchLiveRecording';
import { liveLeftJustNow } from '@ValenceClient/live/liveLeftJustNow';
import { rememberLiveLeft } from '@ValenceClient/live/rememberLiveLeft';
import { recoverTheLiveStream } from '@ValenceClient/live/recoverTheLiveStream';
import { LIVE_STALLS_AFTER_MS } from '@ValenceClient/live/LIVE_STALLS_AFTER_MS';
import { seekInARecording } from '@ValenceClient/live/seekInARecording';
import type { Recoveries } from '@ValenceClient/playback/recoverOrGiveUp';
import { Slider } from '@ValenceMobile/components/Slider/Slider';
import { TheCatchUp } from '@ValenceMobile/components/ALivePlayer/components/TheCatchUp/TheCatchUp';
import type { LiveLeaving, LiveRecording } from '@ValenceContracts/schemas/LiveTv';
import type { VideoSource, VideoView as VideoViewRef } from 'expo-video';
import type { ALivePlayerProps } from './ALivePlayer.types';
import { say } from '@ValenceI18n/say';
import { ASpinner } from '@ValenceMobile/components/ASpinner/ASpinner';

const LEAVE_THEM_UP_FOR = 4000;

const LIFTED_ABOVE_THE_MIDDLE = 104;

const { colours, edge } = PLAYER_LOOK;

const styles = StyleSheet.create({
  bar: {
    backgroundColor: colours.rest,
    borderRadius: 2,
    flex: 1,
    height: 4,
    overflow: 'hidden',
  },
  clock: {
    color: colours.text,
    fontFamily: FONTS.sans.semibold,
    fontSize: 15,
    fontVariant: ['tabular-nums'],
  },
  line: { alignItems: 'center', flexDirection: 'row', gap: 14 },
  middle: {
    alignItems: 'center',
    bottom: 0,
    justifyContent: 'center',
    left: 0,
    position: 'absolute',
    right: 0,
    top: 0,
  },
  middleRow: { alignItems: 'center', flexDirection: 'row', gap: 48 },
  playNudge: { marginLeft: 5 },
  greyed: { opacity: 0.35 },
  backToLiveRoom: { height: PLAYER_LOOK.slot, justifyContent: 'center' },
  backToLive: {
    color: colours.text,
    fontFamily: FONTS.sans.semibold,
    fontSize: 14,
    paddingHorizontal: 14,
  },
  scrubber: { flex: 1, justifyContent: 'center' },
  barFilled: { backgroundColor: colours.text, height: '100%' },
  centre: {
    alignItems: 'center',
    bottom: 0,
    gap: 14,
    justifyContent: 'center',
    left: 0,
    padding: 40,
    position: 'absolute',
    right: 0,
    top: 0,
  },
  foot: { gap: 8 },
  head: { alignItems: 'center', flexDirection: 'row', gap: 12 },
  headEnd: { alignItems: 'center', flexDirection: 'row', gap: 10, marginLeft: 'auto' },
  icon: {
    alignItems: 'center',
    height: PLAYER_LOOK.slot,
    justifyContent: 'center',
    width: PLAYER_LOOK.slot,
  },
  live: {
    backgroundColor: '#d63b3b',
    borderRadius: 6,
    color: colours.text,
    fontFamily: FONTS.sans.bold,
    fontSize: 12,
    letterSpacing: 1,
    overflow: 'hidden',
    paddingHorizontal: 8,
    paddingVertical: 3,
  },
  name: { color: colours.text, flexShrink: 1, fontFamily: FONTS.sans.bold, fontSize: 18 },
  next: { color: colours.quiet, fontFamily: FONTS.sans.semibold, fontSize: 14 },
  onNow: { color: colours.text, fontFamily: FONTS.sans.bold, fontSize: 20 },
  picture: { backgroundColor: '#000000', flex: 1 },
  said: { color: colours.text, fontFamily: FONTS.sans.semibold, fontSize: 16, textAlign: 'center' },
  whole: {
    backgroundColor: colours.scrim,
    bottom: 0,
    justifyContent: 'space-between',
    left: 0,
    position: 'absolute',
    right: 0,
    top: 0,
  },
});

/**
 * One channel playing live, over the whole screen and turned sideways, through the server so the
 * provider's address and login never reach the phone.
 *
 * A tap brings up what is on, laid out as the film player lays it out and drawn with its pieces:
 * the channel and a live mark along the top, with keeping it, AirPlay and picture in picture in one
 * soft capsule and the way out on a circle of its own; the channel before, play or pause and the
 * channel after across the middle, as the film player puts its steps either side of play; and what
 * it is showing now along the foot, with when it started and ends either side of how far through it
 * is, and what follows. A channel that is a web page with its own player opens
 * in the browser, and one that will not play says why in the middle of the picture, lifted above
 * the controls while they are up, as the line saying it is starting is, whose spinner gives way to
 * the one in play while they show, with play, AirPlay and picture in picture greyed out, since there
 * is nothing to play; changing channel, catching up, keeping it and leaving are left as they are.
 *
 * A channel whose provider keeps an archive has a way into its earlier programmes beside keeping
 * it. One chosen plays from its start in the same place, with a timeline that can be moved along in
 * place of how far through the live one is, and back to live where the live mark was; changing
 * channel goes back to live. Whatever played last is named when the next starts, so a provider that
 * allows only one stream at once hands that stream on rather than refusing the next.
 *
 * @param channel - The channel.
 * @param onNow - What it is showing now, where the guide says.
 * @param upNext - What follows, where the guide says.
 * @param now - The time now.
 * @param onPrevious - Told to move to the channel before it, where there is one.
 * @param onNext - Told to move to the channel after it, where there is one.
 * @param onToggleFavourite - Told to keep it as a favourite, or let it go.
 * @param onClose - Told they are done watching.
 * @param startsOn - An earlier programme to play from its start in place of the channel live.
 */
const TheLivePicture = ({
  channel,
  onNow,
  upNext,
  now,
  onPrevious,
  onNext,
  onToggleFavourite,
  onClose,
  startsOn = null,
}: ALivePlayerProps) => {
  const room = useSafeAreaInsets();
  const picture = useRef<VideoViewRef | null>(null);
  const [source, setSource] = useState<VideoSource | null>(null);
  const [refusal, setRefusal] = useState<string | null>(null);
  const [areUp, setAreUp] = useState(true);
  const [touched, setTouched] = useState(0);
  const [fade] = useState(() => new Animated.Value(1));
  const [caught, setCaught] = useState<{ channelId: string; recording: LiveRecording } | null>(
    () => (startsOn === null ? null : { channelId: channel.id, recording: startsOn }),
  );
  const [isCatchingUp, setIsCatchingUp] = useState(false);
  const [played, setPlayed] = useState(0);
  const [leftJustNow] = useState(liveLeftJustNow);
  const lastPlayed = useRef<LiveLeaving | null>(leftJustNow);

  useEffect(
    () => () => {
      if (lastPlayed.current !== null) {
        rememberLiveLeft(lastPlayed.current);
      }
    },
    [],
  );
  const { name } = channelTagsOf(channel.name);
  const recording = caught?.channelId === channel.id ? caught.recording : null;
  const [tunedAgain, setTunedAgain] = useState(0);
  const [startedPartWay, setStartedPartWay] = useState<{
    channelId: string;
    startsAt: string;
    from: number;
  } | null>(null);
  const from =
    recording !== null &&
    startedPartWay?.channelId === channel.id &&
    startedPartWay.startsAt === recording.startsAt
      ? startedPartWay.from
      : 0;
  const asked = useMemo(
    () =>
      recording === null || from === 0
        ? recording
        : {
            ...recording,
            startsAt: new Date(Date.parse(recording.startsAt) + from * 1000).toISOString(),
          },
    [recording, from],
  );
  const recoveries = useRef<Recoveries>({});
  const stopRecovering = useRef<(() => void) | null>(null);
  const resumeAt = useRef(0);

  useEffect(() => {
    resumeAt.current = 0;

    return () => {
      stopRecovering.current?.();
      stopRecovering.current = null;
    };
  }, [channel.id, recording]);

  useEffect(() => {
    let isGone = false;
    const leaving = lastPlayed.current;

    lastPlayed.current =
      recording === null
        ? { channelId: channel.id }
        : {
            channelId: channel.id,
            startsAt: (asked ?? recording).startsAt,
            endsAt: recording.endsAt,
          };

    setSource(null);
    setRefusal(null);
    setPlayed(0);

    void (
      recording === null
        ? watchLiveChannel(channel.id, leaving)
        : watchLiveRecording(channel.id, asked ?? recording, leaving)
    ).then((sent) => {
      if (isGone) {
        return;
      }

      const stream = sent.value;

      if (stream === null) {
        setRefusal(sent.refusal?.message ?? say('screens.liveTvPage.thatChannelCouldNotBePlayed'));

        return;
      }

      if ('embedUrl' in stream) {
        void Linking.openURL(stream.embedUrl);
        onClose();

        return;
      }

      const uri = onThisServer(stream.manifestUrl);

      void theCookiesThisPhoneHolds(uri).then((cookie) => {
        if (!isGone) {
          setSource(cookie === null ? { uri } : { uri, headers: { Cookie: cookie } });
        }
      });
    });

    return () => {
      isGone = true;
    };
  }, [channel.id, recording, asked, onClose, tunedAgain]);

  const player = useVideoPlayer(source, (ready) => {
    ready.showNowPlayingNotification = true;
    ready.staysActiveInBackground = true;
    ready.timeUpdateEventInterval = 1;
  });
  const status = useEvent(player, 'statusChange', { status: player.status });
  const { isPlaying } = useEvent(player, 'playingChange', { isPlaying: player.playing });

  const loseTheStream = useCallback(() => {
    if (stopRecovering.current !== null) {
      return;
    }

    resumeAt.current = recording === null ? 0 : player.currentTime;
    setSource(null);
    stopRecovering.current = recoverTheLiveStream({
      recoveries: recoveries.current,
      onTuneAgain: (next) => {
        stopRecovering.current = null;
        recoveries.current = next;
        setTunedAgain((times) => times + 1);
      },
      onGaveUp: () => {
        stopRecovering.current = null;
        setRefusal(say('screens.liveTvPage.thatChannelCouldNotBePlayed'));
      },
    });
  }, [player, recording, setTunedAgain]);

  useEventListener(player, 'statusChange', ({ status: now }) => {
    if (now === 'error') {
      loseTheStream();
    }
  });

  useEffect(() => {
    if (source === null || status.status !== 'loading') {
      return;
    }

    const stalled = setTimeout(loseTheStream, LIVE_STALLS_AFTER_MS);

    return () => {
      clearTimeout(stalled);
    };
  }, [source, status.status, loseTheStream]);

  useEventListener(player, 'sourceLoad', () => {
    player.play();

    if (resumeAt.current > 0) {
      player.seekBy(resumeAt.current - player.currentTime);
      resumeAt.current = 0;
    }
  });

  useEventListener(player, 'timeUpdate', ({ currentTime }) => {
    setPlayed(currentTime);
  });

  useEffect(() => {
    Animated.timing(fade, {
      toValue: areUp ? 1 : 0,
      duration: areUp ? 160 : 240,
      useNativeDriver: true,
    }).start();

    if (!areUp) {
      return undefined;
    }

    const away = setTimeout(() => {
      setAreUp(false);
    }, LEAVE_THEM_UP_FOR);

    return () => {
      clearTimeout(away);
    };
  }, [areUp, fade, touched]);

  const keepThemUp = () => {
    setAreUp(true);
    setTouched(Date.now());
  };

  const through =
    onNow === null
      ? null
      : Math.min(
          1,
          Math.max(
            0,
            (now - Date.parse(onNow.startsAt)) /
              Math.max(1, Date.parse(onNow.endsAt) - Date.parse(onNow.startsAt)),
          ),
        );
  const isRefused = refusal !== null;
  const besideTheControls = {
    paddingLeft: Math.max(room.left, edge),
    paddingRight: Math.max(room.right, edge),
    transform: [
      {
        translateY: fade.interpolate({
          inputRange: [0, 1],
          outputRange: [0, -LIFTED_ABOVE_THE_MIDDLE],
        }),
      },
    ],
  };
  const hiddenWithTheControls = fade.interpolate({ inputRange: [0, 1], outputRange: [1, 0] });
  const isWaiting = !isRefused && (source === null || status.status === 'loading');
  const runsFor =
    recording === null
      ? 0
      : Math.max(0, (Date.parse(recording.endsAt) - Date.parse(recording.startsAt)) / 1000);
  const backToLive = () => {
    keepThemUp();
    setCaught(null);
    setIsCatchingUp(false);
  };

  return (
    <View style={styles.picture}>
      {source === null ? null : (
        <VideoView
          allowsVideoFrameAnalysis={false}
          ref={picture}
          style={styles.picture}
          player={player}
          allowsPictureInPicture
          startsPictureInPictureAutomatically
          nativeControls={false}
          contentFit="contain"
        />
      )}

      <Button
        tone="bare"
        fills
        label={areUp ? say('common.hideTheControls') : say('common.showTheControls')}
        onPress={() => {
          if (areUp) {
            setAreUp(false);
          } else {
            keepThemUp();
          }
        }}
      />

      {isWaiting ? (
        <Animated.View style={[styles.centre, besideTheControls]} pointerEvents="none">
          <Animated.View style={{ opacity: hiddenWithTheControls }}>
            <ASpinner colour={colours.text} />
          </Animated.View>
          <Text style={styles.said}>{say('screens.liveTvPage.tuningInName', { name })}</Text>
        </Animated.View>
      ) : null}

      {refusal === null ? null : (
        <Animated.View style={[styles.centre, besideTheControls]} pointerEvents="none">
          <Text style={styles.said}>{refusal}</Text>
        </Animated.View>
      )}

      <Animated.View
        pointerEvents={areUp ? 'box-none' : 'none'}
        style={[
          styles.whole,
          {
            opacity: fade,
            paddingBottom: room.bottom + 16,
            paddingLeft: Math.max(room.left, edge),
            paddingRight: Math.max(room.right, edge),
            paddingTop: Math.max(room.top, 14),
          },
        ]}
      >
        <View style={styles.head} pointerEvents="box-none">
          {recording === null ? (
            <Text style={styles.live}>{say('common.live').toUpperCase()}</Text>
          ) : (
            <Button tone="bare" label={say('screens.liveTvPage.backToLive')} onPress={backToLive}>
              <APlayerCapsule>
                <View style={styles.backToLiveRoom}>
                  <Text style={styles.backToLive}>{say('screens.liveTvPage.backToLive')}</Text>
                </View>
              </APlayerCapsule>
            </Button>
          )}
          <Text style={styles.name} numberOfLines={1}>
            {channel.number === null ? name : `${channel.number} · ${name}`}
          </Text>

          <View style={styles.headEnd} pointerEvents="box-none">
            <APlayerCapsule>
              {channel.archiveDays === null ? null : (
                <Button
                  tone="bare"
                  isChosen={recording !== null}
                  label={say('screens.liveTvPage.catchUp')}
                  onPress={() => {
                    keepThemUp();
                    setIsCatchingUp(true);
                  }}
                >
                  <View style={styles.icon}>
                    <Icon of={History} size={PLAYER_LOOK.icon} colour={colours.text} />
                  </View>
                </Button>
              )}

              <Button
                tone="bare"
                isChosen={channel.isFavourite}
                label={
                  channel.isFavourite
                    ? say('screens.liveTvPage.stopKeepingName', { name })
                    : say('screens.liveTvPage.keepName', { name })
                }
                onPress={() => {
                  keepThemUp();
                  onToggleFavourite();
                }}
              >
                <View style={styles.icon}>
                  <Icon
                    of={Star}
                    size={PLAYER_LOOK.icon}
                    colour={channel.isFavourite ? colours.played : colours.text}
                  />
                </View>
              </Button>

              <View
                style={[styles.icon, isRefused && styles.greyed]}
                pointerEvents={isRefused ? 'none' : 'auto'}
              >
                <AirPlayButton isOverPicture />
              </View>

              <Button
                tone="bare"
                label={say('screens.videoPlayer.playerControls.popOut')}
                isDisabled={isRefused}
                onPress={() => {
                  void picture.current?.startPictureInPicture().catch(() => undefined);
                }}
              >
                <View style={[styles.icon, isRefused && styles.greyed]}>
                  <Icon of={PictureInPicture} size={PLAYER_LOOK.icon} colour={colours.text} />
                </View>
              </Button>
            </APlayerCapsule>

            <Button
              tone="bare"
              label={say('phone.watching.theControls.stopWatching')}
              onPress={onClose}
            >
              <APlayerCircle>
                <Icon of={X} size={PLAYER_LOOK.icon} colour={colours.text} />
              </APlayerCircle>
            </Button>
          </View>
        </View>

        <View style={styles.middle} pointerEvents="box-none">
          <View style={styles.middleRow} pointerEvents="box-none">
            <Button
              tone="bare"
              label={say('phone.liveTv.previousChannel')}
              isDisabled={onPrevious === undefined}
              onPress={() => {
                onPrevious?.();
              }}
            >
              <APlayerCircle size="small">
                <View style={onPrevious === undefined ? styles.greyed : null}>
                  <Icon of={ChevronUp} size={30} colour={colours.text} />
                </View>
              </APlayerCircle>
            </Button>

            <Button
              tone="bare"
              label={isPlaying && !isRefused ? say('common.pause') : say('common.play')}
              isDisabled={isRefused}
              onPress={() => {
                keepThemUp();

                if (isPlaying) {
                  player.pause();
                } else {
                  player.play();
                }
              }}
            >
              <APlayerCircle size="big">
                {isRefused ? (
                  <View style={[styles.playNudge, styles.greyed]}>
                    <Icon of={Play} size={PLAYER_LOOK.middle} colour={colours.text} />
                  </View>
                ) : isWaiting ? (
                  <ASpinner colour={colours.text} size={PLAYER_LOOK.middle} />
                ) : (
                  <View style={isPlaying ? null : styles.playNudge}>
                    <Icon
                      of={isPlaying ? Pause : Play}
                      size={PLAYER_LOOK.middle}
                      colour={colours.text}
                    />
                  </View>
                )}
              </APlayerCircle>
            </Button>

            <Button
              tone="bare"
              label={say('phone.liveTv.nextChannel')}
              isDisabled={onNext === undefined}
              onPress={() => {
                onNext?.();
              }}
            >
              <APlayerCircle size="small">
                <View style={onNext === undefined ? styles.greyed : null}>
                  <Icon of={ChevronDown} size={30} colour={colours.text} />
                </View>
              </APlayerCircle>
            </Button>
          </View>
        </View>

        {recording === null ? (
          <View style={styles.foot} pointerEvents="none">
            <Text style={styles.onNow} numberOfLines={1}>
              {onNow === null ? say('screens.liveTvPage.liveNowNoGuide') : onNow.title}
            </Text>

            {onNow === null || through === null ? null : (
              <View style={styles.line}>
                <Text style={styles.clock}>{liveClockTime(onNow.startsAt)}</Text>
                <View style={styles.bar}>
                  <View style={[styles.barFilled, { width: `${(through * 100).toFixed(1)}%` }]} />
                </View>
                <Text style={styles.clock}>{liveClockTime(onNow.endsAt)}</Text>
              </View>
            )}

            {upNext === null ? null : (
              <Text style={styles.next} numberOfLines={1}>
                {say('screens.liveTvPage.nextTimeTitle', {
                  time: liveClockTime(upNext.startsAt),
                  title: upNext.title,
                })}
              </Text>
            )}
          </View>
        ) : (
          <View style={styles.foot} pointerEvents="box-none">
            <Text style={styles.onNow} numberOfLines={1}>
              {recording.title}
            </Text>

            <View style={styles.line} pointerEvents="box-none">
              <Text style={styles.clock}>{liveClockTime(recording.startsAt)}</Text>
              <View style={styles.scrubber}>
                <Slider
                  label={say('common.moveThroughTitle', { title: recording.title })}
                  value={Math.min(from + played, runsFor)}
                  furthest={runsFor}
                  colour={colours.text}
                  restColour={colours.rest}
                  aheadColour={colours.ahead}
                  onScrubbing={keepThemUp}
                  onScrubbed={(to) => {
                    keepThemUp();

                    const seek = seekInARecording({
                      to,
                      from,
                      made: Math.max(0, player.bufferedPosition),
                      runsFor,
                    });

                    if (seek.kind === 'within') {
                      player.seekBy(seek.to - player.currentTime);
                      setPlayed(seek.to);

                      return;
                    }

                    resumeAt.current = seek.to;
                    setStartedPartWay({
                      channelId: channel.id,
                      startsAt: recording.startsAt,
                      from: seek.from,
                    });
                    setTunedAgain((times) => times + 1);
                  }}
                />
              </View>
              <Text style={styles.clock}>{liveClockTime(recording.endsAt)}</Text>
            </View>

            <Text style={styles.next} numberOfLines={1}>
              {say('screens.liveTvPage.dayStartToEnd', {
                day: groupRecordingsByDay([recording], now)[0]?.day ?? '',
                start: liveClockTime(recording.startsAt),
                end: liveClockTime(recording.endsAt),
              })}
            </Text>
          </View>
        )}
      </Animated.View>

      {isCatchingUp ? (
        <TheCatchUp
          channelId={channel.id}
          now={now}
          playing={recording}
          onPlay={(chosen) => {
            keepThemUp();
            setCaught({ channelId: channel.id, recording: chosen });
            setIsCatchingUp(false);
          }}
          onBackToLive={backToLive}
          onClose={() => {
            setIsCatchingUp(false);
          }}
        />
      ) : null}
    </View>
  );
};

TheLivePicture.displayName = 'TheLivePicture';

/**
 * Lays the live picture over everything, in a window of its own that turns with the phone and
 * measures its own safe area, since the one outside it was measured upright.
 *
 * A sheet still being put away, as one is when the channel was chosen from it, is let go first. The
 * phone is turned sideways next, and the window shown once it has been; on the way out it is
 * turned upright first, and the window closed once it has been. iOS turns a window presented over
 * the app only as the app is allowed to turn when it is presented, so a window shown first stays
 * upright; a window allowed only sideways, over an app locked upright as it is once a player has
 * closed, is refused outright, which takes the app down; and a window closed while the phone is
 * turned back makes two turns of one, the window's and the app's, one after the other.
 *
 * @param props - What the picture is told.
 */
const ALivePlayer = (props: ALivePlayerProps) => {
  const { onClose } = props;
  const [isTurned, setIsTurned] = useState(false);
  const isTurnedBack = useRef(false);

  useEffect(() => {
    let isGone = false;

    void whenNoSheetIsLeaving()
      .then(() => (isGone ? undefined : settleTheOrientation(1)))
      .then(() => {
        if (!isGone) {
          setIsTurned(true);
        }
      });

    return () => {
      isGone = true;

      if (!isTurnedBack.current) {
        void settleTheOrientation(-1);
      }
    };
  }, []);

  const close = useCallback(() => {
    if (isTurnedBack.current) {
      return;
    }

    isTurnedBack.current = true;
    void settleTheOrientation(-1).then(onClose);
  }, [onClose]);

  return isTurned ? (
    <Modal
      visible
      animationType="fade"
      supportedOrientations={['portrait', 'landscape']}
      statusBarTranslucent
      onRequestClose={close}
    >
      <SafeAreaProvider>
        <TheLivePicture {...props} onClose={close} />
      </SafeAreaProvider>
    </Modal>
  ) : null;
};

ALivePlayer.displayName = 'ALivePlayer';

export { ALivePlayer };
