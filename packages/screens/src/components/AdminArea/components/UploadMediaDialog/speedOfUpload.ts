type UploadSample = { at: number; bytes: number };

const WINDOW_MS = 8000;
const SHORTEST_MS = 2000;

/**
 * How fast an upload is going, judged over the last few seconds rather than since it began, so a
 * connection that slows or picks up shows it soon. A run only a moment old has not said enough
 * to judge by, and is given no speed at all rather than a wild one.
 *
 * @param samples - How many bytes had been sent at each moment, oldest first, in milliseconds.
 * @returns Bytes a second, or null where there is too little to judge by.
 */
const speedOfUpload = (samples: readonly UploadSample[]): number | null => {
  const last = samples.at(-1);

  if (last === undefined) {
    return null;
  }

  const first = samples.find((sample) => last.at - sample.at <= WINDOW_MS) ?? last;
  const span = last.at - first.at;

  return span < SHORTEST_MS ? null : ((last.bytes - first.bytes) / span) * 1000;
};

export type { UploadSample };
export { speedOfUpload };
