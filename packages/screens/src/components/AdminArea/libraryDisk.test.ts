import { describe, expect, it } from "vitest";
import { libraryDisk } from "@ValenceScreens/components/AdminArea/libraryDisk";
import type { DiskUse } from "@ValenceScreens/components/AdminArea/libraryDisk";

const disk = (mountPoint: string, totalBytes: number, availableBytes: number): DiskUse => ({
  mountPoint,
  device: null,
  totalBytes,
  availableBytes,
});

const root = disk("/", 500, 250);
const media = disk("/media", 8000, 4000);

describe("libraryDisk", () => {
  it("has nothing to report before any reading", () => {
    expect(libraryDisk([], ["/media/films"])).toBeNull();
  });

  it("has nothing to report for a server with no libraries", () => {
    expect(libraryDisk([root, media], [])).toBeNull();
  });

  it("falls back to the root when nothing more specific holds the path", () => {
    expect(libraryDisk([root, media], ["/srv/films"])).toBe(root);
  });

  it("reports a library sitting on the mount point itself", () => {
    expect(libraryDisk([root, media], ["/media"])).toBe(media);
  });

  it("places nothing when no mount holds the path at all", () => {
    expect(libraryDisk([media], ["/srv/films"])).toBeNull();
  });
});
