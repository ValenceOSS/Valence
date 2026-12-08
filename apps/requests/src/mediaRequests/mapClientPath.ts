import { join } from 'node:path';
import type { DownloadClientRecord } from '@ValenceRequests/downloads/DownloadClientRecord';

const WINDOWS = /^(?:[a-z]:(?:[\\/]|$)|\\\\)/iu;

/**
 * Where a download client's file is as this service sees it, where the two see the downloads
 * folder by different names — as two containers mounting it at different places do, or a client
 * running on Windows beside this service in a container. A Windows folder is matched the way
 * Windows matches it, whichever way its slashes lean and whatever the case of its letters, the
 * same on a server set to any language, and what lies inside it is given back with forward slashes.
 * A path outside the client's folder, or a client with no folder set, is taken as it is.
 *
 * @param path - The path as the client gave it.
 * @param client - The client, with its folder and the same folder here.
 * @returns The path here.
 */
const mapClientPath = (
  path: string,
  { remotePath, localPath }: Pick<DownloadClientRecord, 'remotePath' | 'localPath'>,
): string => {
  if (remotePath === '' || localPath === '') {
    return path;
  }

  if (WINDOWS.test(remotePath)) {
    const folder = remotePath.replaceAll('\\', '/').replace(/\/+$/u, '');
    const given = path.replaceAll('\\', '/');
    const inside = given.slice(folder.length);
    const isInFolder =
      given.slice(0, folder.length).toUpperCase() === folder.toUpperCase() &&
      (inside === '' || inside.startsWith('/'));

    return isInFolder ? join(localPath, ...inside.split('/').filter((part) => part !== '')) : path;
  }

  const prefix = remotePath.endsWith('/') ? remotePath : `${remotePath}/`;

  if (path === remotePath) {
    return localPath;
  }

  return path.startsWith(prefix) ? join(localPath, path.slice(prefix.length)) : path;
};

export { mapClientPath };
