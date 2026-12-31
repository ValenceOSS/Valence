import type { PresencePlaybackHealth } from "@ValenceServer/presence/PresenceService";

const FASTEST_PLAYBACK = 2;

const SLACK_SECONDS = 1;

/**
 * Takes a player's word that nothing is buffered only where it can be so. A player can lose sight of
 * what it has loaded for a moment and say nothing, while the film plays on. Where it was still
 * playing through what it last said it held, what is left of that stands in, and runs down to
 * nothing if it goes on saying so. A film that has stopped moving, or was moved elsewhere, is
 * believed at once.
 *
 * @param before - The last reading, or null where this is the first or the film was not playing on from it.
 * @param reading - The reading just sent.
 * @param elapsedMs - How long since the last one.
 * @returns The reading, with the buffer it can be taken to have.
 */
const settleBuffer = (
  before: PresencePlaybackHealth | null,
  reading: PresencePlaybackHealth,
  elapsedMs: number,
): PresencePlaybackHealth => {
  if (before === null || reading.bufferedAheadSeconds > 0) {
    return reading;
  }

  const moved = reading.positionSeconds - before.positionSeconds;

  if (moved <= 0 || moved > (elapsedMs / 1000) * FASTEST_PLAYBACK + SLACK_SECONDS) {
    return reading;
  }

  return { ...reading, bufferedAheadSeconds: Math.max(0, before.bufferedAheadSeconds - moved) };
};

export { settleBuffer };
