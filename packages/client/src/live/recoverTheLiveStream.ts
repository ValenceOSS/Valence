import { recoverOrGiveUp } from '@ValenceClient/playback/recoverOrGiveUp';
import type { Recoveries } from '@ValenceClient/playback/recoverOrGiveUp';
import { isTheServerUp } from '@ValenceClient/session/isTheServerUp';
import { waitForTheServer } from '@ValenceClient/session/waitForTheServer';

type RecoveringTheLiveStream = {
  recoveries: Recoveries;
  onTuneAgain: (recoveries: Recoveries) => void;
  onGaveUp: () => void;
};

/**
 * What a live player does once its stream is lost, failing or stopping for too long: where the
 * server is down, it waits for it to come back and tunes in again; where the server is up, the
 * stream alone was lost, as it is when the media service restarts, and it tunes in again at once,
 * unless it has already failed twice in quick succession, the way a film's stream is recovered.
 *
 * @param recovering - When the stream was last tuned in again, and what to do next.
 * @returns What stops the recovery, for a player closed or moved on while it waits.
 */
const recoverTheLiveStream = ({
  recoveries,
  onTuneAgain,
  onGaveUp,
}: RecoveringTheLiveStream): (() => void) => {
  const life: { isStopped: boolean; stopWaiting: () => void } = {
    isStopped: false,
    stopWaiting: () => undefined,
  };

  void isTheServerUp().then((isUp) => {
    if (life.isStopped) {
      return;
    }

    if (!isUp) {
      life.stopWaiting = waitForTheServer({
        onBack: () => {
          onTuneAgain(recoveries);
        },
        onGaveUp,
      });

      return;
    }

    const next = recoverOrGiveUp(recoveries, Date.now());

    if (next.shouldRecover) {
      onTuneAgain(next.recoveries);
    } else {
      onGaveUp();
    }
  });

  return () => {
    life.isStopped = true;
    life.stopWaiting();
  };
};

export { recoverTheLiveStream };
