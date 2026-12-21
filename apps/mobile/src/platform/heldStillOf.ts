import { documentDirectory } from 'expo-file-system/legacy';

/**
 * Where a kept episode's still is, on this phone: a frame from the episode itself, kept beside it
 * so a list of one programme's episodes can tell them apart away from the server.
 *
 * @param downloadId - The prepared download it came from.
 * @returns Its address, as an image reads a file.
 */
const heldStillOf = (downloadId: string): string =>
  `${documentDirectory ?? ''}held/${downloadId}.still.jpg`;

export { heldStillOf };
