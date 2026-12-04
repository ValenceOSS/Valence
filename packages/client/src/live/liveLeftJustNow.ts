import { LIVE_LEFT } from '@ValenceClient/live/LIVE_LEFT';
import type { LiveLeaving } from '@ValenceContracts/schemas/LiveTv';

const STILL_HELD_FOR_MS = 10_000;

/**
 * The channel or programme a player on this device closed on in the last ten seconds, for the next
 * player to name as the one it is leaving, and nothing after that. The media service holds a stream
 * nobody is reading for those ten seconds before it gives it up, so on an account allowing one
 * stream, a channel opened straight after closing another would be refused without it; after
 * them, the stream has been given up already, and naming it could only stop somebody else who has
 * since started watching it. It is told once, so the player after next does not name it again.
 *
 * @param now - The time now, in milliseconds.
 * @returns What was left, where it was left just now.
 */
const liveLeftJustNow = (now = Date.now()): LiveLeaving | null => {
  const { leaving, at } = LIVE_LEFT;

  LIVE_LEFT.leaving = null;

  return leaving !== null && now - at < STILL_HELD_FOR_MS ? leaving : null;
};

export { liveLeftJustNow };
