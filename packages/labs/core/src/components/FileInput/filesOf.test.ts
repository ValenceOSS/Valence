import { describe, expect, it } from "vitest";
import type { DroppedEntry } from "@ValenceLabs/core/components/FileInput/FileInput.types";
import { filesOf } from "@ValenceLabs/core/components/FileInput/filesOf";

const file = (name: string) => new File(["x"], name);

const fileEntry = (f: File): DroppedEntry => ({
  isFile: true,
  isDirectory: false,
  file: (done) => done(f),
});

describe("filesOf", () => {
  it("takes the plain files when nothing was dropped as an entry", async () => {
    const one = file("a.srt");
    expect(await filesOf({ items: [], files: [one] })).toEqual([one]);
  });

  it("opens dropped folders all the way down", async () => {
    const a = file("a.mkv");
    const b = file("b.mkv");
    let read = false;
    const folder: DroppedEntry = {
      isFile: false,
      isDirectory: true,
      createReader: () => ({
        readEntries: (done) => {
          const batch = read ? [] : [fileEntry(b)];
          read = true;
          done(batch);
        },
      }),
    };
    const items = [{ webkitGetAsEntry: () => fileEntry(a) }, { webkitGetAsEntry: () => folder }];
    expect(await filesOf({ items, files: [] })).toEqual([a, b]);
  });

  it("keeps where a file sat inside a dropped folder", async () => {
    const inner = file("Arrival.mkv");
    const loose = file("Dune.mkv");
    const got = await filesOf({
      items: [
        {
          webkitGetAsEntry: () => ({
            ...fileEntry(inner),
            fullPath: "/Arrival (2016)/Arrival.mkv",
          }),
        },
        { webkitGetAsEntry: () => ({ ...fileEntry(loose), fullPath: "/Dune.mkv" }) },
      ],
      files: [],
    });
    expect(got.map((one) => one.webkitRelativePath || one.name)).toEqual([
      "Arrival (2016)/Arrival.mkv",
      "Dune.mkv",
    ]);
  });

  it("skips a file that cannot be read", async () => {
    const broken: DroppedEntry = {
      isFile: true,
      isDirectory: false,
      file: (_done, failed) => failed(),
    };
    expect(await filesOf({ items: [{ webkitGetAsEntry: () => broken }], files: [] })).toEqual([]);
  });
});
