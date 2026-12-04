const MINUTE_S = 60;

type SeekingInARecording = {
  to: number;
  from: number;
  made: number;
  runsFor: number;
};

type RecordingSeek = { kind: 'within'; to: number } | { kind: 'from'; from: number; to: number };

/**
 * How a player reaches a moment in an earlier programme, which is made from the provider's
 * recording as it is watched, so only what has been made so far can be sought through: within it,
 * the stream is sought; before where the stream began, or past what has been made, the programme is
 * started again from that minute, since a provider starts a recording only on the minute, and then
 * sought to the second.
 *
 * @param seeking - Where to go and where the stream began, in seconds into the programme, how far
 *   into the stream has been made, and how long the programme runs.
 * @returns Where to seek in the stream playing, or the minute to start again from and where to seek
 *   once it has.
 */
const seekInARecording = ({ to, from, made, runsFor }: SeekingInARecording): RecordingSeek => {
  const goingTo = Math.min(Math.max(to, 0), runsFor);

  if (goingTo >= from && goingTo - from <= made) {
    return { kind: 'within', to: goingTo - from };
  }

  const startsAgainAt = Math.max(
    0,
    Math.min(Math.floor(goingTo / MINUTE_S), Math.ceil(runsFor / MINUTE_S) - 1) * MINUTE_S,
  );

  return { kind: 'from', from: startsAgainAt, to: goingTo - startsAgainAt };
};

export type { RecordingSeek };

export { seekInARecording };
