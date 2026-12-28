const STEREO = 2;

const LEAST_KBPS_PER_CHANNEL = 64;

/**
 * How many channels are worth keeping within a limit on a soundtrack's bitrate: all of them where
 * each gets at least 64 kb/s, and otherwise stereo, since surround held to the 128 kb/s of a low
 * quality step sounds far worse than the same sound folded into two channels.
 *
 * @param channels - How many channels would be kept with no limit.
 * @param ceilingKbps - The limit, or null where there is none.
 * @returns How many to keep.
 */
const channelsWithin = (channels: number, ceilingKbps: number | null): number =>
  ceilingKbps === null || ceilingKbps >= channels * LEAST_KBPS_PER_CHANNEL
    ? channels
    : Math.min(channels, STEREO);

export { channelsWithin };
