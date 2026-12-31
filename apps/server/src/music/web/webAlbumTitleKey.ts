import { nameKey } from "@ValenceServer/music/nameKey";
import { tidyAlbumTitle } from "@ValenceServer/music/web/tidyAlbumTitle";

/**
 * An album title reduced to what two catalogues agree on: no year, edition or EP after it, and no
 * " - Single" or " - EP" the way Apple lists them.
 *
 * @param title - The title.
 * @returns What it is matched on.
 */
const webAlbumTitleKey = (title: string): string =>
  nameKey(tidyAlbumTitle(title.replace(/\s+-\s+(?:EP|Single)\s*$/i, "")));

export { webAlbumTitleKey };
