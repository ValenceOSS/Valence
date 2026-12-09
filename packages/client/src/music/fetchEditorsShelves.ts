import { readFromServer } from '@ValenceClient/query/readFromServer';
import { EditorsShelvesSchema } from '@ValenceContracts/schemas/MusicEditors';
import type { EditorsShelf } from '@ValenceContracts/schemas/MusicEditors';

/**
 * Reads the rows of playlists the catalogues' editors are showing, the season's among them.
 *
 * @returns The rows, Apple Music's where it has any.
 */
const fetchEditorsShelves = async (): Promise<EditorsShelf[]> =>
  (await readFromServer('/api/music/editors', EditorsShelvesSchema)).shelves;

export { fetchEditorsShelves };
