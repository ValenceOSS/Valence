import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { ActivityIndicator, Animated, StyleSheet, Text, View } from "react-native";
import { useVideoPlayer, VideoView } from "expo-video";
import { useQuery } from "@tanstack/react-query";
import { liveQueries } from "@ValenceClient/query/liveQueries";
import { useLiveWindow } from "@ValenceClient/live/useLiveWindow";
import { favouritesFirst } from "@ValenceClient/live/favouritesFirst";
import { onNowAndNext } from "@ValenceClient/live/onNowAndNext";
import { watchLiveChannel } from "@ValenceClient/live/watchLiveChannel";
import { watchLiveRecording } from "@ValenceClient/live/watchLiveRecording";
import { liveLeftJustNow } from "@ValenceClient/live/liveLeftJustNow";
import { rememberLiveLeft } from "@ValenceClient/live/rememberLiveLeft";
import { onTheServer } from "@ValenceTv/platform/theServersOrigin";
import { signedHeaders } from "@ValenceTv/platform/theSessionToken";
import { useKeepsStill } from "@ValenceTv/platform/useKeepsStill";
import { useMenuButton } from "@ValenceTv/navigation/useMenuButton";
import { useRemote } from "@ValenceTv/remote/useRemote";
import { Focusable } from "@ValenceTv/components/Focusable/Focusable";
import { channelTagsOf } from "@ValenceClient/live/channelTagsOf";
import type { LiveChannel, LiveLeaving, LiveRecording } from "@ValenceContracts/schemas/LiveTv";
import { videoFill } from "@ValenceTv/theme/videoFill";
import { lineOnAndroid } from "@ValenceTv/theme/lineOnAndroid";
import { tokens } from "@ValenceTv/theme/tokens";
import { NowAndNext } from "@ValenceTv/screens/LivePlayer/components/NowAndNext/NowAndNext";
import { CatchUpPanel } from "@ValenceTv/screens/LivePlayer/components/CatchUpPanel/CatchUpPanel";
import type { HWEvent } from "react-native";
import type { LivePlayerProps } from "@ValenceTv/screens/LivePlayer/LivePlayer.types";
import { t } from "@ValenceI18n/t";
import { FONT_FAMILIES } from "@ValenceNative/theme/FONT_FAMILIES";
import { recoverTheLiveStream } from "@ValenceClient/live/recoverTheLiveStream";
import { LIVE_STALLS_AFTER_MS } from "@ValenceClient/live/LIVE_STALLS_AFTER_MS";
import { seekInARecording } from "@ValenceClient/live/seekInARecording";
import type { Recoveries } from "@ValenceClient/playback/recoverOrGiveUp";

const TUNES_AFTER_MS = 600;

const SHOWN_FOR_MS = 5000;

const GIVES_UP_AFTER_MS = 20_000;

const FADES_MS = 220;

const STEP_SECONDS = 10;

type Tuning = { kind: "starting" } | { kind: "playing" } | { kind: "problem"; message: string };

type Tuned = { channelId: string; tuning: Tuning };

/**
 * A live channel, filling the screen. Up and down change channel, through the same channels in the
 * same order as the guide, favourites first; the channel shown changes at once and the stream follows
 * once the remote rests, so flicking through channels does not start a stream for each. What is on
 * now and next is shown over the picture each time the channel changes, and whenever the remote is
 * pressed, and fades after a few seconds. Play/pause pauses the picture. Menu puts the details away,
 * and then goes back to the guide.
 *
 * On a channel whose provider keeps an archive, right opens its earlier programmes down the side of
 * the picture. One chosen plays from its start in place of the channel; left and right then step
 * back and on through it, Back goes back to live, and changing channel goes back to live too.
 * Whatever played last is named when the next starts, so a provider that allows only one stream at
 * once hands that stream on rather than refusing the next.
 *
 * The screen holds the remote itself, so the guide's programme left behind it is not pressed again
 * or held, and a channel the guide stops listing while it is watched stays named and can still be
 * stepped away from. Nothing the player reports counts until the stream it is about has been put
 * in, so news of a stream it has since been told to leave is not taken as news of the next.
 *
 * @param channelId - The channel chosen in the guide.
 * @param onLeave - Told to go back to the guide, with the channel last watched.
 * @param onShowing - Told each channel shown, for going back to the guide from outside the player.
 * @param startsOn - An earlier programme to play from its start in place of the channel live.
 */
const LivePlayer = ({ channelId, onLeave, onShowing, startsOn }: LivePlayerProps) => {
  const { from, until, now } = useLiveWindow();
  const guide = useQuery(
    liveQueries.guide(new Date(from).toISOString(), new Date(until).toISOString()),
  );
  const channels = useMemo(() => favouritesFirst(guide.data?.channels ?? []), [guide.data]);
  const [showing, setShowing] = useState(channelId);
  const [tuned, setTuned] = useState(channelId);
  const [state, setState] = useState<Tuned>({ channelId, tuning: { kind: "starting" } });
  const [isUp, setIsUp] = useState(true);
  const hides = useRef<ReturnType<typeof setTimeout> | null>(null);
  const isStill = useKeepsStill();
  const [shown] = useState(() => new Animated.Value(1));
  const player = useVideoPlayer(null, (ready) => {
    ready.timeUpdateEventInterval = 1;
  });
  const loaded = useRef<string | null>(null);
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
  const [caught, setCaught] = useState<{
    channelId: string;
    recording: LiveRecording;
    from: number;
  } | null>(() => (startsOn === undefined ? null : { channelId, recording: startsOn, from: 0 }));
  const [isCatchingUp, setIsCatchingUp] = useState(false);
  const [played, setPlayed] = useState(0);
  const [lastKnown, setLastKnown] = useState<{ channel: LiveChannel; at: number } | null>(null);

  const at = channels.findIndex((one) => one.id === showing);
  const found = channels[at] ?? null;
  const channel = found ?? (lastKnown?.channel.id === showing ? lastKnown.channel : null);

  useEffect(() => {
    if (found !== null) {
      setLastKnown((was) =>
        was?.channel === found && was.at === at ? was : { channel: found, at },
      );
    }
  }, [found, at]);
  useEffect(() => {
    onShowing(showing);
  }, [onShowing, showing]);

  const { onNow, upNext } = onNowAndNext(guide.data?.programmes ?? [], showing, now);
  const recording = caught?.channelId === tuned && tuned === showing ? caught.recording : null;
  const startedFrom = recording === null ? 0 : (caught?.from ?? 0);
  const caughtRecording = caught?.recording ?? null;

  const touch = useCallback(() => {
    setIsUp(true);

    if (hides.current !== null) {
      clearTimeout(hides.current);
    }

    hides.current = setTimeout(() => {
      setIsUp(false);
    }, SHOWN_FOR_MS);
  }, []);

  useEffect(() => {
    touch();

    return () => {
      if (hides.current !== null) {
        clearTimeout(hides.current);
      }
    };
  }, [touch]);

  const tuning: Tuning = showing === state.channelId ? state.tuning : { kind: "starting" };
  const isHeld = isUp || tuning.kind !== "playing";

  useEffect(() => {
    Animated.timing(shown, {
      toValue: isHeld ? 1 : 0,
      duration: isStill ? 0 : FADES_MS,
      useNativeDriver: true,
    }).start();
  }, [isHeld, isStill, shown]);

  useEffect(() => {
    if (showing === tuned) {
      return;
    }

    const settles = setTimeout(() => {
      setTuned(showing);
    }, TUNES_AFTER_MS);

    return () => {
      clearTimeout(settles);
    };
  }, [showing, tuned]);

  const [tunedAgain, setTunedAgain] = useState(0);
  const recoveries = useRef<Recoveries>({});
  const stopRecovering = useRef<(() => void) | null>(null);
  const resumeAt = useRef(0);

  useEffect(() => {
    resumeAt.current = 0;

    return () => {
      stopRecovering.current?.();
      stopRecovering.current = null;
    };
  }, [caughtRecording, tuned]);

  const loseTheStream = useCallback(() => {
    const lost = loaded.current;

    if (stopRecovering.current !== null || lost === null) {
      return;
    }

    resumeAt.current = caught?.channelId === lost ? player.currentTime : 0;
    loaded.current = null;
    setState({ channelId: lost, tuning: { kind: "starting" } });
    void player.replaceAsync(null);
    stopRecovering.current = recoverTheLiveStream({
      recoveries: recoveries.current,
      onTuneAgain: (next) => {
        stopRecovering.current = null;
        recoveries.current = next;
        setTunedAgain((times) => times + 1);
      },
      onGaveUp: () => {
        stopRecovering.current = null;
        setState({
          channelId: lost,
          tuning: {
            kind: "problem",
            message: t("screens.liveTvPage.thatChannelCouldNotBePlayed"),
          },
        });
      },
    });
  }, [caught, player]);

  const arrive = useCallback(() => {
    setState((was) =>
      loaded.current === null || was.channelId !== loaded.current || was.tuning.kind === "playing"
        ? was
        : { ...was, tuning: { kind: "playing" } },
    );
  }, []);

  useEffect(() => {
    let isGone = false;

    setState({ channelId: tuned, tuning: { kind: "starting" } });
    loaded.current = null;
    player.pause();
    setPlayed(0);

    const catching =
      caught === null || caught.channelId !== tuned
        ? null
        : caught.from === 0
          ? caught.recording
          : {
              ...caught.recording,
              startsAt: new Date(
                Date.parse(caught.recording.startsAt) + caught.from * 1000,
              ).toISOString(),
            };
    const leaving = lastPlayed.current;

    lastPlayed.current =
      catching === null
        ? { channelId: tuned }
        : { channelId: tuned, startsAt: catching.startsAt, endsAt: catching.endsAt };

    const giveUp = (message: string) => {
      setState({ channelId: tuned, tuning: { kind: "problem", message } });
      void player.replaceAsync(null);
    };

    void (
      catching === null
        ? watchLiveChannel(tuned, leaving)
        : watchLiveRecording(tuned, catching, leaving)
    )
      .then((sent) => {
        if (isGone) {
          return;
        }

        const stream = sent.value;

        if (stream === null) {
          giveUp(sent.refusal?.message ?? t("screens.liveTvPage.thatChannelCouldNotBePlayed"));

          return;
        }

        if ("embedUrl" in stream) {
          giveUp(t("tv.livePlayer.playsOnAComputerOrPhone"));

          return;
        }

        void player
          .replaceAsync({
            uri: onTheServer(stream.manifestUrl),
            headers: signedHeaders(),
            contentType: "hls",
          })
          .then(() => {
            if (isGone) {
              return;
            }

            loaded.current = tuned;
            player.play();

            if (resumeAt.current > 0) {
              player.seekBy(resumeAt.current - player.currentTime);
              resumeAt.current = 0;
            }

            if (player.status === "readyToPlay" || player.playing) {
              arrive();
            }
          })
          .catch(() => {
            if (!isGone) {
              giveUp(t("screens.liveTvPage.thatChannelCouldNotBePlayed"));
            }
          });
      })
      .catch(() => {
        if (!isGone) {
          giveUp(t("screens.liveTvPage.thatChannelCouldNotBePlayed"));
        }
      });

    const waited = setTimeout(() => {
      if (!isGone) {
        setState((was) =>
          was.channelId === tuned && was.tuning.kind === "starting"
            ? {
                channelId: tuned,
                tuning: { kind: "problem", message: t("screens.liveTvPage.itSentNoPictures") },
              }
            : was,
        );
      }
    }, GIVES_UP_AFTER_MS);

    return () => {
      isGone = true;
      clearTimeout(waited);
    };
  }, [arrive, caught, player, tuned, tunedAgain]);

  useEffect(() => {
    const stall: { timer: ReturnType<typeof setTimeout> | null } = { timer: null };

    const listening = [
      player.addListener("statusChange", ({ status }) => {
        if (stall.timer !== null) {
          clearTimeout(stall.timer);
          stall.timer = null;
        }

        if (status === "readyToPlay") {
          arrive();
        }

        if (status === "loading" && loaded.current !== null) {
          stall.timer = setTimeout(loseTheStream, LIVE_STALLS_AFTER_MS);
        }

        if (status === "error") {
          loseTheStream();
        }
      }),
      player.addListener("playingChange", ({ isPlaying }) => {
        if (isPlaying) {
          arrive();
        }
      }),
      player.addListener("timeUpdate", ({ currentTime }) => {
        setPlayed(currentTime);
      }),
    ];

    return () => {
      if (stall.timer !== null) {
        clearTimeout(stall.timer);
      }

      for (const one of listening) {
        one.remove();
      }
    };
  }, [arrive, loseTheStream, player]);

  const move = useCallback(
    (by: number) => {
      const from = at === -1 ? (lastKnown?.at ?? -1) : at;

      if (channels.length < 2 || from === -1) {
        return;
      }

      const next =
        channels[(Math.min(from, channels.length - 1) + by + channels.length) % channels.length];

      if (next !== undefined) {
        setShowing(next.id);
        setCaught(null);
      }
    },
    [at, channels, lastKnown],
  );

  const skip = useCallback(
    (by: number) => {
      if (recording === null || caught === null) {
        return;
      }

      const seek = seekInARecording({
        to: startedFrom + player.currentTime + by,
        from: startedFrom,
        made: Math.max(0, player.bufferedPosition),
        runsFor: (Date.parse(recording.endsAt) - Date.parse(recording.startsAt)) / 1000,
      });

      if (seek.kind === "within") {
        player.seekBy(seek.to - player.currentTime);

        return;
      }

      resumeAt.current = seek.to;
      setCaught({ ...caught, from: seek.from });
      setTunedAgain((times) => times + 1);
    },
    [caught, player, recording, startedFrom],
  );

  const hear = useCallback(
    (event: HWEvent) => {
      if (isCatchingUp) {
        return;
      }

      switch (event.eventType) {
        case "up":
          move(-1);
          touch();
          break;
        case "down":
          move(1);
          touch();
          break;
        case "playPause":
          if (player.playing) {
            player.pause();
          } else {
            player.play();
          }
          touch();
          break;
        case "left":
          skip(-STEP_SECONDS);
          touch();
          break;
        case "right":
          if (recording !== null) {
            skip(STEP_SECONDS);
          } else if (channel !== null && channel.archiveDays !== null) {
            setIsCatchingUp(true);
          }
          touch();
          break;
        case "select":
          touch();
          break;
      }
    },
    [channel, isCatchingUp, move, player, recording, skip, touch],
  );

  useRemote(hear);

  const putAway = useCallback(() => {
    if (hides.current !== null) {
      clearTimeout(hides.current);
    }

    setIsUp(false);
  }, []);

  const leave = useCallback(() => {
    onLeave(showing);
  }, [onLeave, showing]);

  const stopCatchingUp = useCallback(() => {
    setIsCatchingUp(false);
  }, []);

  const backToLive = useCallback(() => {
    setCaught(null);
    setIsCatchingUp(false);
    touch();
  }, [touch]);

  useMenuButton(
    isCatchingUp
      ? stopCatchingUp
      : isUp && tuning.kind === "playing"
        ? putAway
        : recording !== null
          ? backToLive
          : leave,
  );

  return (
    <View style={styles.screen}>
      <VideoView
        player={player}
        pointerEvents="none"
        nativeControls={false}
        contentFit="contain"
        style={videoFill}
      />

      <Focusable
        label={channel === null ? t("common.liveTv") : channelTagsOf(channel.name).name}
        hasPreferredFocus
        scale={1}
        onPress={touch}
        style={StyleSheet.absoluteFill}
      >
        <View style={StyleSheet.absoluteFill} />
      </Focusable>

      {tuning.kind === "starting" ? (
        <View style={styles.middle} pointerEvents="none">
          <ActivityIndicator size="large" color={tokens.colours.text} />
          {channel === null ? null : (
            <Text style={styles.tuningIn}>
              {t("screens.liveTvPage.tuningInName", { name: channelTagsOf(channel.name).name })}
            </Text>
          )}
        </View>
      ) : null}

      {channel === null ? null : (
        <Animated.View style={[StyleSheet.absoluteFill, { opacity: shown }]} pointerEvents="none">
          <NowAndNext
            channel={channel}
            onNow={onNow}
            upNext={upNext}
            now={now}
            problem={tuning.kind === "problem" ? tuning.message : null}
            recording={
              recording === null ? null : { item: recording, played: startedFrom + played }
            }
          />
        </Animated.View>
      )}

      {isCatchingUp && channel !== null ? (
        <CatchUpPanel
          channelId={channel.id}
          now={now}
          playing={recording}
          onPlay={(chosen) => {
            setCaught({ channelId: channel.id, recording: chosen, from: 0 });
            setIsCatchingUp(false);
            touch();
          }}
          onBackToLive={backToLive}
        />
      ) : null}
    </View>
  );
};

LivePlayer.displayName = "LivePlayer";

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: "#000000" },
  middle: {
    ...StyleSheet.absoluteFill,
    alignItems: "center",
    gap: tokens.space.md,
    justifyContent: "center",
  },
  tuningIn: {
    fontFamily: FONT_FAMILIES.sans,
    color: tokens.colours.text,
    fontSize: tokens.type.body,
    ...lineOnAndroid(tokens.type.body),
    fontWeight: "600",
  },
});

export { LivePlayer };
