import { useCallback, useEffect, useRef, useState } from 'react';
import { skipsIntrosHere } from '@ValenceClient/playback/skipsIntrosHere';
import { watchForIntros } from '@ValenceClient/playback/watchForIntros';
import type { IntroWatch } from '@ValenceClient/playback/watchForIntros';
import type { PartyPlayback } from '@ValenceClient/party/PartyPlayback';
import type { MediaSegment } from '@ValenceContracts/schemas/MediaSegment';

const INTRO_SKIPPED_SHOWS_MS = 6000;

const NO_SEGMENTS: readonly MediaSegment[] = [];

/**
 * Skips each intro a viewing plays into, where the profile watching chose that and the party it is
 * in, if any, lets this player move the room, and keeps the intro just skipped for a while so the
 * player can say so and offer it back.
 *
 * @param mediaId - What is playing; everything seen is forgotten when it changes.
 * @param opensAt - Where the player was asked to begin.
 * @param segments - Its marked stretches.
 * @param positionSeconds - Where the player is now.
 * @param isPlaying - Whether it is playing, which is the only time a moment counts.
 * @param isOn - Whether the profile watching chose to skip intros.
 * @param party - The watch party this viewing is part of, where it is part of one.
 * @param onMoveTo - Told to move the film to a moment, as skipping by hand would.
 * @returns The intro just skipped, or null, how to go back to its start, and how to stop saying so.
 */
const useSkippingIntros = ({
  mediaId,
  opensAt,
  segments,
  positionSeconds,
  isPlaying,
  isOn,
  party,
  onMoveTo,
}: {
  mediaId: string;
  opensAt: number;
  segments: readonly MediaSegment[];
  positionSeconds: number;
  isPlaying: boolean;
  isOn: boolean;
  party: Pick<PartyPlayback, 'isHost'> | null | undefined;
  onMoveTo: (seconds: number) => void;
}): { skipped: MediaSegment | null; onWatchIt: () => void; onForget: () => void } => {
  const seen = useRef<{ mediaId: string; watch: IntroWatch | null }>({ mediaId, watch: null });
  const moveTo = useRef(onMoveTo);
  const [skipped, setSkipped] = useState<{ mediaId: string; intro: MediaSegment } | null>(null);
  const skips = skipsIntrosHere({ isOn, party });

  useEffect(() => {
    moveTo.current = onMoveTo;
  });

  useEffect(() => {
    if (seen.current.mediaId !== mediaId) {
      seen.current = { mediaId, watch: null };
    }

    if (!isPlaying || !Number.isFinite(positionSeconds)) {
      return;
    }

    const counted = watchForIntros({
      watch: seen.current.watch,
      opensAt,
      segments: skips ? segments : NO_SEGMENTS,
      seconds: positionSeconds,
    });

    seen.current = { mediaId, watch: counted.watch };

    if (counted.skip === null) {
      return;
    }

    setSkipped({ mediaId, intro: counted.skip });
    moveTo.current(counted.skip.endSeconds);
  }, [mediaId, opensAt, segments, positionSeconds, isPlaying, skips]);

  useEffect(() => {
    if (skipped === null) {
      return undefined;
    }

    const gone = setTimeout(() => {
      setSkipped(null);
    }, INTRO_SKIPPED_SHOWS_MS);

    return () => {
      clearTimeout(gone);
    };
  }, [skipped]);

  const shown = skipped !== null && skipped.mediaId === mediaId ? skipped.intro : null;

  const onWatchIt = useCallback(() => {
    if (shown === null) {
      return;
    }

    setSkipped(null);
    moveTo.current(shown.startSeconds);
  }, [shown]);

  const onForget = useCallback(() => {
    setSkipped(null);
  }, []);

  return { skipped: shown, onWatchIt, onForget };
};

export { useSkippingIntros, INTRO_SKIPPED_SHOWS_MS };
