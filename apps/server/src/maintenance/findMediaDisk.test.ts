import { describe, expect, it } from "vitest";
import { findMediaDisk } from "@ValenceServer/maintenance/findMediaDisk";
import type { DiskUse } from "@ValenceServer/maintenance/DiskUse";

const TERABYTE = 1024 * 1024 * 1024 * 1024;

const disk = (mountPoint: string, totalBytes: number, availableBytes: number): DiskUse => ({
  mountPoint,
  totalBytes,
  availableBytes,
});

describe("findMediaDisk", () => {
  const root = disk("/", TERABYTE, TERABYTE / 2);
  const films = disk("/mnt/films", 8 * TERABYTE, 3 * TERABYTE);
  const shows = disk("/mnt/shows", 8 * TERABYTE, TERABYTE);

  it("finds nothing where no library is on a disk it knows", () => {
    expect(findMediaDisk([], [root, films])).toBeNull();
  });

  it("finds the disk a library lives on", () => {
    expect(findMediaDisk(["/mnt/films/Movies"], [root, films, shows])).toEqual(films);
  });

  it("takes the tightest disk where the libraries live on more than one", () => {
    expect(findMediaDisk(["/mnt/films/Movies", "/mnt/shows/TV"], [root, films, shows])).toEqual(
      shows,
    );
  });
});
