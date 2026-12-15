import type { ReleaseDownloads } from '@ValenceMetrics/downloads/Downloads';
import type { ShareRow } from '@ValenceMetrics/stats/MetricsStats';

/**
 * The given releases as shares of their downloads together, largest first, so a share card can
 * draw them.
 *
 * @param releases - The releases, each with its downloads.
 * @returns One row a release, its downloads standing in for installs.
 */
const releaseShares = (releases: readonly ReleaseDownloads[]): ShareRow[] => {
  const total = releases.reduce((sum, release) => sum + release.downloads, 0);

  return total === 0
    ? []
    : releases
        .map((release) => ({
          id: release.tag,
          label: release.tag,
          installs: release.downloads,
          share: release.downloads / total,
        }))
        .toSorted((one, other) => other.installs - one.installs);
};

export { releaseShares };
