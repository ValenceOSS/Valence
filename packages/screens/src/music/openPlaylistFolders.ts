import { z } from 'zod';

const STORAGE_KEY = 'valence.openPlaylistFolders';

const OpenFoldersSchema = z.array(z.string().max(64)).max(500);

/**
 * Reads which playlist folders this viewer left open in the sidebar, on this device.
 *
 * @returns The open folders.
 */
const readOpenPlaylistFolders = (): ReadonlySet<string> => {
  try {
    const parsed = OpenFoldersSchema.safeParse(
      JSON.parse(window.localStorage.getItem(STORAGE_KEY) ?? '[]'),
    );

    return new Set(parsed.success ? parsed.data : []);
  } catch {
    return new Set();
  }
};

/**
 * Remembers which playlist folders this viewer left open in the sidebar, on this device.
 *
 * @param open - The open folders.
 */
const saveOpenPlaylistFolders = (open: ReadonlySet<string>): void => {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify([...open].slice(0, 500)));
  } catch {}
};

export { readOpenPlaylistFolders, saveOpenPlaylistFolders };
