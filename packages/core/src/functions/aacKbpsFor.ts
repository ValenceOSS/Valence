const KBPS_PER_CHANNEL = 128;

const LEAST_KBPS = 384;

/**
 * The bitrate a soundtrack is converted to AAC at: 128 kb/s for each channel, so 7.1 is given as
 * much room for each speaker as 5.1 is, and never under 384 kb/s, which is plenty for stereo.
 *
 * @param channels - How many channels the encode keeps.
 * @returns The bitrate, in kb/s.
 */
const aacKbpsFor = (channels: number): number => Math.max(LEAST_KBPS, KBPS_PER_CHANNEL * channels);

export { aacKbpsFor };
