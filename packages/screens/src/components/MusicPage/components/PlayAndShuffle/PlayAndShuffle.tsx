import { Play as PlayFilledIcon } from "@keyline-icons/react/fill";
import { Shuffle as ShuffleIcon } from "@keyline-icons/react";
import { Button } from "@ValenceLabs/core/components/Button/Button";
import { useMusicPlayer } from "@ValenceClient/music/useMusicPlayer";
import type { PlayAndShuffleProps } from "@ValenceScreens/components/MusicPage/components/PlayAndShuffle/PlayAndShuffle.types";

/**
 * The two ways to start a list of tracks at the head of an album, a playlist, a mix or the liked
 * songs: a large play from the first track, and shuffle from anywhere in it. Both wait while the
 * list is empty.
 *
 * @param tracks - What is played.
 * @param source - Where the tracks came from, so the queue can say.
 * @param playLabel - What the play button does, in words.
 * @param shuffleLabel - What the shuffle button does, in words.
 * @param isOrdered - Whether the list is meant to be heard in its order, which plays it so and
 *   leaves nothing to shuffle.
 */
const PlayAndShuffle = ({
  tracks,
  source,
  playLabel,
  shuffleLabel,
  isOrdered = false,
}: PlayAndShuffleProps) => {
  const { player } = useMusicPlayer();

  return (
    <>
      <Button
        size="lg"
        icon={PlayFilledIcon}
        data-music-play
        className="w-full"
        disabled={tracks.length === 0}
        onClick={() => {
          player.play(tracks, 0, { source, isOrdered });
        }}
      >
        {playLabel}
      </Button>

      <Button
        variant="ghost"
        size="lg"
        icon={ShuffleIcon}
        label={shuffleLabel}
        disabled={tracks.length === 0 || isOrdered}
        onClick={() => {
          player.play(tracks, Math.floor(Math.random() * tracks.length), {
            source,
            isOrdered,
            isShuffled: true,
          });
        }}
      />
    </>
  );
};

PlayAndShuffle.displayName = "PlayAndShuffle";

export { PlayAndShuffle };
