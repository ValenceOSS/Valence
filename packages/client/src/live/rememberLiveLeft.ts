import { LIVE_LEFT } from '@ValenceClient/live/LIVE_LEFT';
import type { LiveLeaving } from '@ValenceContracts/schemas/LiveTv';

/**
 * Remembers the channel or programme a player was showing as it closed, so the next player opened
 * on this device straight after can name it as the one being left.
 *
 * @param leaving - What it was showing.
 * @param at - When it closed, in milliseconds.
 */
const rememberLiveLeft = (leaving: LiveLeaving, at = Date.now()): void => {
  LIVE_LEFT.leaving = leaving;
  LIVE_LEFT.at = at;
};

export { rememberLiveLeft };
