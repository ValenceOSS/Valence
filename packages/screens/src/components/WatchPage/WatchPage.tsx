import { useWatchingMay } from "@ValenceClient/profiles/useWatchingMay";
import { useIsWatchingKids } from "@ValenceClient/profiles/useIsWatchingKids";
import type { VideoPlayerProps } from "@ValenceScreens/components/VideoPlayer/VideoPlayer.types";
import { useEffect, useRef, useState } from "react";
import { motion, useReducedMotionConfig } from "motion/react";
import { SplashScreenWithBrand } from "@ValenceScreens/components/SplashScreenWithBrand/SplashScreenWithBrand";
import { VideoPlayer } from "@ValenceScreens/components/VideoPlayer/VideoPlayer";
import { PreRoll } from "@ValenceScreens/components/PreRoll/PreRoll";
import { usePreRoll } from "@ValenceClient/playback/usePreRoll";
import { PartyMenu } from "@ValenceScreens/components/PartyMenu/PartyMenu";
import { PartyPasswordDialog } from "@ValenceScreens/components/PartyPasswordDialog/PartyPasswordDialog";
import { useWhereToBegin } from "@ValenceClient/party/useWhereToBegin";
import { usePartyPlayback } from "@ValenceClient/party/usePartyPlayback";
import { invitationTo } from "@ValenceClient/party/invitationTo";
import { mayMoveTheParty } from "@ValenceClient/party/mayMoveTheParty";
import { countCarriedOn } from "@ValenceClient/playback/countCarriedOn";
import { decideWhatFollows } from "@ValenceClient/playback/decideWhatFollows";
import { nextEpisode } from "@ValenceCore/functions/nextEpisode";
import { useShuffledNext } from "@ValenceClient/playback/useShuffledNext";
import { useShowEpisodes } from "@ValenceScreens/library/useShowEpisodes";
import { watchedFraction, hasWatchedToTheEnd } from "@ValenceContracts/schemas/WatchProgress";
import { STILL_WATCHING_OFF } from "@ValenceContracts/schemas/StillWatching";
import { NOTHING_OPEN } from "@ValenceScreens/navigation/NOTHING_OPEN";
import { writeMusicView } from "@ValenceClient/music/musicView";
import { usePlace } from "@ValenceScreens/navigation/usePlace";
import { useShell } from "@ValenceClient/shell/useShell";
import { useQuietMusic } from "@ValenceScreens/music/useQuietMusic";
import type { MediaSummary } from "@ValenceContracts/schemas/Library";
import { t } from "@ValenceI18n/t";

const PROGRESS_EVERY_SECONDS = 5;

/**
 * The player, filling the screen, and the watch party that may be watching along with it. Moving
 * on to another title once something has played keeps the player in place, on the title before
 * until the next is known, so a player in fullscreen stays in fullscreen rather than being swapped
 * for the loading screen. The first title still waits for where to begin. Outside a watch party,
 * the server's pre-roll clips play before a title that starts from the beginning, between one
 * episode and the next, and after the credits.
 *
 * Where the profile asks whether anybody is still watching after so many episodes have followed on
 * their own, the player's paused screen asks it over the last frame, in place of starting the
 * next, and waits for an answer.
 *
 * The player's shuffle button picks what follows at random from the episodes not yet played in this
 * shuffle, once for each episode so the offer of it holds still; turning it on starts a new shuffle
 * with the episode on now counted as played, and once every episode has had its turn nothing follows.
 */
const WatchPage = () => {
  useQuietMusic();

  const {
    known,
    progress,
    isProgressReady,
    reportProgress,
    readProgress,
    startOverride,
    watchParty,
    household,
    watcher,
    setStartOverride,
  } = useShell();

  const { place, go, replace } = usePlace();
  const mayJoinParties = useWatchingMay("mayJoinParties");
  const isKids = useIsWatchingKids();
  const filmParty = watchParty.party?.kind === "watch" ? watchParty.party : null;
  const prefersReducedMotion = useReducedMotionConfig();

  const markedAtRef = useRef(0);
  const [askingAbout, setAskingAbout] = useState<MediaSummary | null>(null);
  const [carriedOn, setCarriedOn] = useState(0);
  const carriedOnToRef = useRef<string | null>(null);

  const playing = place.playing === null ? null : (known.get(place.playing) ?? null);
  const [openedOn] = useState(place.playing);
  const [lastShown, setLastShown] = useState<MediaSummary | null>(null);
  const [hasPlayed, setHasPlayed] = useState(false);
  const [endedId, setEndedId] = useState<string | null>(null);
  const followedRef = useRef<string | null>(null);
  const followUpRef = useRef<() => void>(() => {});
  const showEpisodes = useShowEpisodes(playing, [...known.values()]);

  useEffect(() => {
    if (playing !== null) {
      setLastShown(playing);
    }
  }, [playing]);

  useEffect(() => {
    markedAtRef.current = 0;

    void readProgress();
  }, [place.playing, readProgress]);

  useEffect(() => {
    setCarriedOn((was) =>
      countCarriedOn({
        nowPlaying: place.playing,
        carriedOnTo: carriedOnToRef.current,
        carriedOn: was,
      }),
    );
  }, [place.playing]);

  const shuffled = useShuffledNext({
    isOn: place.isShuffling,
    playingId: playing?.id ?? null,
    episodes: showEpisodes,
  });

  const following =
    playing === null
      ? null
      : place.isShuffling
        ? shuffled.next
        : nextEpisode(showEpisodes, playing);
  const decided = decideWhatFollows({
    following,
    carriedOn,
    askAfter: watcher?.askStillWatchingAfter ?? STILL_WATCHING_OFF,
    playsOnByItself: !isKids,
  });

  const partyPlayback = usePartyPlayback(watchParty, playing?.id ?? null);
  const mayMove = mayMoveTheParty(filmParty, watchParty.meConnectionId);
  const mayChooseWhatPlays = filmParty === null || mayMove;
  const moveThePartyTo = (mediaId: string) => {
    watchParty.send({ kind: "changeWhatIsPlaying", mediaId });
  };
  const carryOnTo = (episode: MediaSummary, carriedOnNow: number) => {
    if (filmParty !== null && !mayMove) {
      return;
    }

    setCarriedOn(carriedOnNow);
    carriedOnToRef.current = episode.id;

    if (filmParty === null) {
      go({ playing: episode.id, inspecting: null });
    } else {
      moveThePartyTo(episode.id);
    }
  };
  const stopWatching = (id: string) => {
    if (filmParty !== null) {
      watchParty.leave();
    }

    go({ playing: null, party: null, inspecting: id });
  };
  const leaveFor = (next: Parameters<typeof go>[0], atSeconds: number) => {
    if (filmParty !== null) {
      watchParty.leave();
    }

    if (playing !== null) {
      setStartOverride({ mediaId: playing.id, seconds: Math.floor(atSeconds) });
    }

    replace({ party: null });
    go({ ...NOTHING_OPEN, party: null, ...next });
  };
  const found = playing === null ? undefined : progress.get(playing.id);
  const startAt =
    playing !== null && startOverride?.mediaId === playing.id
      ? startOverride.seconds
      : found === undefined || found.isFinished
        ? 0
        : Math.floor(found.positionSeconds);
  const beginning = useWhereToBegin({
    watchParty,
    invitedTo: place.party,
    mediaId: playing?.id ?? null,
    resumeSeconds: startAt,
    isReady: isProgressReady || (playing !== null && startOverride?.mediaId === playing.id),
  });

  const isCarryingOn =
    hasPlayed && lastShown !== null && place.playing !== null && place.party === null;
  const shown = playing ?? (isCarryingOn ? lastShown : null);
  const isWaiting =
    shown === null ||
    (!isCarryingOn && !isProgressReady && startOverride?.mediaId !== shown.id) ||
    (!isCarryingOn && beginning.kind === "wait");

  useEffect(() => {
    if (!isWaiting) {
      setHasPlayed(true);
    }
  }, [isWaiting]);

  const isAlone = filmParty === null && place.party === null;
  const isFollowedOnTo = playing !== null && playing.id !== openedOn;
  const isFromTheTop =
    playing !== null && beginning.kind !== "wait" && beginning.atSeconds === 0 && isAlone;
  const preRoll = usePreRoll(
    playing?.id ?? null,
    isFromTheTop ? (isFollowedOnTo ? "between" : "start") : null,
  );
  const afterwards = usePreRoll(playing?.id ?? null, isAlone ? "after" : null);

  usePreRoll(following?.id ?? null, isAlone ? "between" : null);

  const isAfterTheCredits = endedId !== null && endedId === playing?.id;

  useEffect(() => {
    if (endedId !== null && endedId !== place.playing) {
      setEndedId(null);
      followedRef.current = null;
    }
  }, [endedId, place.playing]);

  useEffect(() => {
    followUpRef.current = () => {
      if (shown === null) {
        return;
      }

      if (decided.kind === "nothing") {
        go({ playing: null, inspecting: shown.id });

        return;
      }

      if (decided.kind === "ask") {
        setAskingAbout(decided.episode);

        return;
      }

      carryOnTo(decided.episode, carriedOn + 1);
    };
  });

  useEffect(() => {
    if (isAfterTheCredits && afterwards.kind === "none" && followedRef.current !== endedId) {
      followedRef.current = endedId;
      followUpRef.current();
    }
  }, [isAfterTheCredits, afterwards.kind, endedId]);

  if (shown === null) {
    return <SplashScreenWithBrand hasMark={true} marksPlace="valence-mark" />;
  }

  if (!isCarryingOn && !isProgressReady && startOverride?.mediaId !== shown.id) {
    return <SplashScreenWithBrand hasMark={true} marksPlace="valence-mark" />;
  }

  if (!isCarryingOn && beginning.kind === "wait") {
    return (
      <SplashScreenWithBrand
        label={t("common.joiningTheWatchParty")}
        hasMark={true}
        marksPlace="valence-mark"
      />
    );
  }

  if (preRoll.kind === "asking" && !isFollowedOnTo) {
    return <SplashScreenWithBrand hasMark={true} marksPlace="valence-mark" />;
  }

  const clip = isAfterTheCredits ? afterwards : preRoll;

  if (clip.kind === "clip") {
    return (
      <main className="valence-below-the-bar z-40 flex flex-col bg-shade">
        <PreRoll
          key={clip.address}
          address={clip.address}
          label={t("common.loadingTitle", { title: shown.title })}
          isSkippable={clip.isSkippable}
          onDone={clip.onDone}
        />
      </main>
    );
  }

  if (isAfterTheCredits) {
    return <SplashScreenWithBrand hasMark={true} marksPlace="valence-mark" />;
  }

  return (
    <motion.main
      initial={{ opacity: 0, scale: prefersReducedMotion === true ? 1 : 1.04 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ duration: prefersReducedMotion === true ? 0.15 : 0.45, ease: [0.2, 0, 0, 1] }}
      className="valence-below-the-bar z-40 flex flex-col bg-shade"
    >
      <VideoPlayer
        media={shown}
        startSeconds={beginning.kind === "wait" ? 0 : beginning.atSeconds}
        partyNotice={watchParty.notice}
        isImmersive
        onScreen={{
          onOpenPerson: (person, atSeconds) => {
            leaveFor({ person }, atSeconds);
          },
          onOpenAlbum: (id, atSeconds) => {
            leaveFor(
              { section: "music", listen: writeMusicView({ kind: "album", id }) },
              atSeconds,
            );
          },
        }}
        {...(mayJoinParties
          ? {
              renderPartyMenu: ({
                isHidden,
                isPlaying,
                onOpenChange,
              }: Parameters<NonNullable<VideoPlayerProps["renderPartyMenu"]>>[0]) => (
                <PartyMenu
                  party={filmParty}
                  durationSeconds={shown.durationSeconds}
                  meConnectionId={watchParty.meConnectionId}
                  startedHere={watchParty.startedHere}
                  waitingFor={watchParty.waitingFor}
                  isHidden={isHidden}
                  onOpenChange={onOpenChange}
                  onOpen={() => {
                    watchParty.open(shown.id, "watch", isPlaying);
                  }}
                  onSetRole={watchParty.setRole}
                  onLoosen={watchParty.loosen}
                  chat={watchParty.chat}
                  onWrite={watchParty.write}
                  onRemove={watchParty.remove}
                  onSetPassword={watchParty.setPassword}
                  people={household}
                  onAsk={watchParty.ask}
                  onLeave={() => {
                    watchParty.leave();
                    go({ party: null });
                  }}
                  {...(filmParty === null
                    ? {}
                    : {
                        invitation: invitationTo(
                          filmParty.id,
                          filmParty.mediaId,
                          window.location.origin,
                        ),
                      })}
                  onCopyInvitation={async (invitation) => {
                    await navigator.clipboard.writeText(invitation);
                  }}
                />
              ),
            }
          : {})}
        {...(partyPlayback === null ? {} : { party: partyPlayback })}
        episodes={mayChooseWhatPlays ? showEpisodes : []}
        following={mayChooseWhatPlays ? following : null}
        onSelectEpisode={(episode) => {
          if (filmParty === null) {
            go({ playing: episode.id });
          } else if (mayMove) {
            moveThePartyTo(episode.id);
          }
        }}
        willCarryOn={decided.kind === "play" && mayChooseWhatPlays}
        {...(mayChooseWhatPlays && showEpisodes.length > 1
          ? {
              shuffle: {
                isOn: place.isShuffling,
                onToggle: () => {
                  replace({ isShuffling: !place.isShuffling });
                },
              },
            }
          : {})}
        {...(askingAbout === null
          ? {}
          : {
              stillWatching: {
                upNext: askingAbout,
                onCarryOn: () => {
                  setAskingAbout(null);
                  carryOnTo(askingAbout, 0);
                },
                onStop: () => {
                  setAskingAbout(null);
                  stopWatching(shown.id);
                },
              },
            })}
        watchedFractionFor={(mediaId) => {
          const held = progress.get(mediaId);

          return held === undefined ? undefined : watchedFraction(held);
        }}
        onProgress={(positionSeconds, durationSeconds) => {
          const whole = Math.floor(positionSeconds);

          if (Math.abs(whole - markedAtRef.current) < PROGRESS_EVERY_SECONDS) {
            return;
          }

          markedAtRef.current = whole;

          reportProgress({
            mediaId: shown.id,
            positionSeconds,
            durationSeconds,
            isFinished: hasWatchedToTheEnd(positionSeconds, durationSeconds),
            updatedAt: new Date().toISOString(),
          });
        }}
        onEnded={() => {
          if (filmParty !== null && (decided.kind === "nothing" || !mayMove)) {
            return;
          }

          if (afterwards.kind === "clip" && decided.kind !== "ask") {
            setEndedId(shown.id);

            return;
          }

          followUpRef.current();
        }}
        onClose={() => {
          stopWatching(shown.id);
          void readProgress();
        }}
      />

      <PartyPasswordDialog
        isOpen={watchParty.passwordWanted !== null}
        wasWrong={watchParty.passwordWanted?.wasWrong ?? false}
        onJoin={(password) => {
          watchParty.join(watchParty.passwordWanted?.partyId ?? "", password);
        }}
        onClose={() => {
          watchParty.stopAsking();
          go({ party: null });
        }}
      />
    </motion.main>
  );
};

WatchPage.displayName = "WatchPage";

export { WatchPage };
