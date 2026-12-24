import type { Gif } from '@ValenceContracts/schemas/Gif';

/**
 * Fetches a chosen GIF as a file, so it becomes somebody's picture the same way an upload does.
 *
 * @param gif - The GIF chosen.
 * @returns The file, or null when it could not be fetched.
 */
const pictureOfGif = async (gif: Gif): Promise<File | null> => {
  const response = await fetch(gif.picture).catch(() => null);

  if (response === null || !response.ok) {
    return null;
  }

  const bytes = await response.blob().catch(() => null);

  return bytes === null ? null : new File([bytes], `${gif.id}.gif`, { type: 'image/gif' });
};

export { pictureOfGif };
