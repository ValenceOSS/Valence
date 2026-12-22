/**
 * How long an audiobook's files last together.
 *
 * @param files - The files.
 * @returns Their length in seconds, none where no length is known.
 */
const secondsOfFiles = (
  files: readonly { durationSeconds?: number | null | undefined }[],
): number => files.reduce((total, file) => total + (file.durationSeconds ?? 0), 0);

export { secondsOfFiles };
