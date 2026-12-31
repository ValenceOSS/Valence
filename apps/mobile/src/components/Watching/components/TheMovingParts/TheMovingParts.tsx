import { useEvent } from "expo";
import { useEffect, useState } from "react";
import { describeSkip, skippableAt } from "@ValenceClient/playback/fetchSegments";
import { useSkippingIntros } from "@ValenceClient/playback/useSkippingIntros";
import { TheNotice } from "@ValenceMobile/components/TheNotice/TheNotice";
import { t } from "@ValenceI18n/t";
import { nextEpisodeOfferAt } from "@ValenceClient/playback/nextEpisodeOfferAt";
import { TheNextEpisode } from "@ValenceMobile/components/Watching/components/TheNextEpisode/TheNextEpisode";
import { TheControls } from "@ValenceMobile/components/Watching/components/TheControls/TheControls";
import { TheSkip } from "@ValenceMobile/components/Watching/components/TheSkip/TheSkip";
import { TheSubtitles } from "@ValenceMobile/components/Watching/components/TheSubtitles/TheSubtitles";
import type { TheMovingPartsProps } from "@ValenceMobile/components/Watching/components/TheMovingParts/TheMovingParts.types";

/**
 * Everything in the player that moves with the film: the offer to skip, the offer of the next
 * episode as one ends, the subtitles and the controls.
 *
 * It is the one part of the player told where the film has got to, so the picture and the panels
 * around it are not drawn again every time the clock moves.
 *
 * @param player - What is playing.
 * @param segments - The film's marked stretches, to offer skipping.
 * @param cues - The lines of the track being read.
 * @param subtitleOffset - How far the lines are moved against the film.
 * @param captionStyle - How this phone draws the lines.
 * @param frame - Where the film's whole frame is drawn on the screen, so a line the script put at a
 *   point is drawn over that point, or nothing until the frame's size is known.
 * @param screen - The size of the screen the film is drawn on.
 * @param areControlsDrawn - Whether the controls are drawn.
 * @param onMoveTo - Told to move the film to a moment, by skipping a marked stretch or scrubbing.
 * @param next - Whether the next episode starts on its own at the end, whether the player is held
 *   at the end after a move there, how long this one runs as the library knows it, so the offer
 *   comes at its real end rather than the end of a stream still being made, and how to start the
 *   next now; or null where there is no next episode,
 *   or nothing is to be offered just now.
 * @param castAt - How far in a Chromecast has got, while it is cast, in place of the phone's own.
 * @param intros - What is playing, where it was asked to begin, whether the profile watching skips
 *   intros by itself and the party it is watching in, so each intro played into is skipped and said.
 * @param controls - What the controls are told, apart from where the film is.
 */
const TheMovingParts = ({
  player,
  segments,
  cues,
  subtitleOffset,
  captionStyle,
  frame,
  screen,
  areControlsDrawn,
  onMoveTo,
  next,
  controls,
  castAt = null,
  intros,
}: TheMovingPartsProps) => {
  const [isNextAway, setIsNextAway] = useState(false);
  const ticking = useEvent(player, "timeUpdate", {
    currentTime: player.currentTime,
    bufferedPosition: player.bufferedPosition,
    currentLiveTimestamp: null,
    currentOffsetFromLive: null,
  });
  const moving = useEvent(player, "playingChange", { isPlaying: player.playing });
  const offerHere =
    next === null
      ? null
      : nextEpisodeOfferAt({
          segments,
          positionSeconds: ticking.currentTime,
          durationSeconds: next.runsFor,
        });
  const isInTheEnd = offerHere !== null;
  const offer = isNextAway && next?.isHeldAtTheEnd !== true ? null : offerHere;

  useEffect(() => {
    if (!isInTheEnd) {
      setIsNextAway(false);
    }
  }, [isInTheEnd]);
  const skipping = useSkippingIntros({
    mediaId: intros.mediaId,
    opensAt: intros.opensAt,
    segments,
    positionSeconds: ticking.currentTime,
    isPlaying: moving.isPlaying && castAt === null,
    isOn: intros.isOn,
    party: intros.party,
    onMoveTo,
  });
  const skippable =
    offer === null && skipping.skipped === null ? skippableAt(segments, ticking.currentTime) : null;

  return (
    <>
      {offer === null || next === null ? null : (
        <TheNextEpisode
          offer={offer}
          isCounting={next.isCounting}
          onPlay={next.onPlay}
          onWatchCredits={() => {
            setIsNextAway(true);
          }}
        />
      )}

      {skipping.skipped === null ? null : (
        <TheNotice
          says={t("common.introSkipped")}
          onDismiss={skipping.onForget}
          action={{ label: t("common.watchTheIntro"), onPress: skipping.onWatchIt }}
        />
      )}

      {skippable === null ? null : (
        <TheSkip
          says={describeSkip(skippable)}
          onSkip={() => {
            onMoveTo(skippable.endSeconds);
          }}
        />
      )}

      <TheSubtitles
        cues={cues}
        atSeconds={ticking.currentTime - subtitleOffset}
        isPlaying={moving.isPlaying}
        captionStyle={captionStyle}
        isClearOfTheControls={areControlsDrawn}
        frame={frame}
        screen={screen}
      />

      {areControlsDrawn ? (
        <TheControls
          {...controls}
          segments={segments}
          at={
            castAt !== null
              ? castAt
              : Number.isFinite(ticking.currentTime)
                ? ticking.currentTime
                : 0
          }
          runsFor={Number.isFinite(player.duration) ? player.duration : 0}
          buffered={Number.isFinite(ticking.bufferedPosition) ? ticking.bufferedPosition : 0}
          onSeek={(to) => {
            controls.onTouched();
            onMoveTo(to);
          }}
        />
      ) : null}
    </>
  );
};

TheMovingParts.displayName = "TheMovingParts";

export { TheMovingParts };
