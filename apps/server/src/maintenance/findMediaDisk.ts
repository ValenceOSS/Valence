import type { DiskUse } from "@ValenceServer/maintenance/DiskUse";
import { findMountFor } from "@ValenceServer/maintenance/findDisksUnderPressure";

/**
 * Picks the one filesystem worth charting for the libraries: of the disks holding any of them, the
 * one with the least room left, the same one the admin area reports as the libraries' storage.
 *
 * @param paths - Where the libraries live.
 * @param disks - The filesystems the monitor knows about.
 * @returns That filesystem, or null where none of the libraries can be placed on one.
 */
const findMediaDisk = (paths: readonly string[], disks: DiskUse[]): DiskUse | null =>
  paths
    .flatMap((path) => findMountFor(path, disks) ?? [])
    .reduce<DiskUse | null>(
      (tightest, disk) =>
        tightest === null || disk.availableBytes < tightest.availableBytes ? disk : tightest,
      null,
    );

export { findMediaDisk };
