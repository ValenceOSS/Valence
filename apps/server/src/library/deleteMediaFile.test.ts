import { chmod, mkdir, mkdtemp, readdir, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { deleteMediaFile } from "@ValenceServer/library/deleteMediaFile";

let root = "";

beforeEach(async () => {
  root = await mkdtemp(join(tmpdir(), "valence-delete-"));
});

afterEach(async () => {
  await chmod(root, 0o755).catch(() => undefined);
  await rm(root, { recursive: true, force: true });
});

/**
 * Makes a file, and the folders it sits in.
 *
 * @param path - Where, inside the library.
 */
const place = async (path: string) => {
  const at = join(root, path);

  await mkdir(join(at, ".."), { recursive: true });
  await writeFile(at, "x");
};

describe("deleteMediaFile", () => {
  it("deletes the file with what was kept beside it for it, and leaves another film be", async () => {
    await place("Arrival (2016)/Arrival (2016).mkv");
    await place("Arrival (2016)/Arrival (2016).en.srt");
    await place("Arrival (2016)/Arrival (2016).nfo");
    await place("Arrival (2016)/Arrival (2016)-poster.jpg");
    await place("Arrival (2016)/Arrival (2016).Extended.mkv");
    await place("Arrival (2016)/notes.txt");

    await expect(
      deleteMediaFile(root, join(root, "Arrival (2016)/Arrival (2016).mkv")),
    ).resolves.toEqual({ kind: "deleted" });
    expect((await readdir(join(root, "Arrival (2016)"))).sort()).toEqual([
      "Arrival (2016).Extended.mkv",
      "notes.txt",
    ]);
  });

  it("deletes the copies Valence kept of it, beside it or in its own folder", async () => {
    await place("Arrival (2016)/Arrival (2016).mkv");
    await place("Arrival (2016)/Arrival (2016) - 1080p H264.valence.mp4");
    await place(".valence/0b5c.mkv");
    await place(".valence/other.mkv");

    await expect(
      deleteMediaFile(root, join(root, "Arrival (2016)/Arrival (2016).mkv"), [
        join(root, "Arrival (2016)/Arrival (2016) - 1080p H264.valence.mp4"),
        join(root, ".valence/0b5c.mkv"),
      ]),
    ).resolves.toEqual({ kind: "deleted" });
    expect((await readdir(root)).sort()).toEqual([".valence"]);
    expect(await readdir(join(root, ".valence"))).toEqual(["other.mkv"]);
  });

  it("never deletes a kept copy said to be outside the library", async () => {
    const elsewhere = await mkdtemp(join(tmpdir(), "valence-elsewhere-"));

    await writeFile(join(elsewhere, "keep.mp4"), "x");
    await place("Film/Film.mkv");

    await deleteMediaFile(root, join(root, "Film/Film.mkv"), [join(elsewhere, "keep.mp4")]);

    expect(await readdir(elsewhere)).toEqual(["keep.mp4"]);
    await rm(elsewhere, { recursive: true, force: true });
  });

  it("takes away the folders it leaves empty, and never the library itself", async () => {
    await place("Show/Season 1/S01E01.mkv");
    await place("Show/poster.jpg");

    await deleteMediaFile(root, join(root, "Show/Season 1/S01E01.mkv"));

    expect(await readdir(join(root, "Show"))).toEqual(["poster.jpg"]);

    await place("Film.mkv");
    await deleteMediaFile(root, join(root, "Film.mkv"));

    expect(await readdir(root)).toEqual(["Show"]);
  });

  it("deletes every part of a film kept as several files, with what was kept for the film", async () => {
    await place("Arrival (2016)/Arrival (2016) - cd1.mkv");
    await place("Arrival (2016)/Arrival (2016) - cd1.en.srt");
    await place("Arrival (2016)/Arrival (2016) - cd2.mkv");
    await place("Arrival (2016)/Arrival (2016) - cd2.en.srt");
    await place("Arrival (2016)/Arrival (2016).nfo");
    await place("Arrival (2016)/Arrival (2016)-poster.jpg");

    await expect(
      deleteMediaFile(
        root,
        join(root, "Arrival (2016)/Arrival (2016) - cd1.mkv"),
        [],
        [join(root, "Arrival (2016)/Arrival (2016) - cd2.mkv")],
      ),
    ).resolves.toEqual({ kind: "deleted" });
    await expect(readdir(root)).resolves.toEqual([]);
  });

  it("leaves what is kept by a split film’s name while another copy of the film still uses it", async () => {
    for (const other of ["Arrival (2016).mkv", "Arrival (2016) - 1080p.mkv"]) {
      await rm(join(root, "Films"), { recursive: true, force: true });
      await place("Films/Arrival (2016) - cd1.mkv");
      await place("Films/Arrival (2016) - cd2.mkv");
      await place(`Films/${other}`);
      await place("Films/Arrival (2016).nfo");

      await deleteMediaFile(
        root,
        join(root, "Films/Arrival (2016) - cd1.mkv"),
        [],
        [join(root, "Films/Arrival (2016) - cd2.mkv")],
      );

      await expect(readdir(join(root, "Films"))).resolves.toEqual(
        [other, "Arrival (2016).nfo"].toSorted(),
      );
    }
  });

  it("refuses a split film with any part outside the library, before touching anything", async () => {
    await place("Arrival (2016)/Arrival (2016) - cd1.mkv");

    await expect(
      deleteMediaFile(
        root,
        join(root, "Arrival (2016)/Arrival (2016) - cd1.mkv"),
        [],
        [join(tmpdir(), "Arrival (2016) - cd2.mkv")],
      ),
    ).resolves.toEqual({ kind: "outside" });
    await expect(readdir(join(root, "Arrival (2016)"))).resolves.toEqual([
      "Arrival (2016) - cd1.mkv",
    ]);
  });

  it("counts a file already gone as deleted", async () => {
    await expect(deleteMediaFile(root, join(root, "Gone.mkv"))).resolves.toEqual({
      kind: "deleted",
    });
  });

  it("refuses a path outside the library, or the library itself, before touching anything", async () => {
    const elsewhere = await mkdtemp(join(tmpdir(), "valence-elsewhere-"));

    await writeFile(join(elsewhere, "Film.mkv"), "x");

    await expect(deleteMediaFile(root, join(elsewhere, "Film.mkv"))).resolves.toEqual({
      kind: "outside",
    });
    await expect(deleteMediaFile(root, `${root}-other/Film.mkv`)).resolves.toEqual({
      kind: "outside",
    });
    await expect(deleteMediaFile(root, root)).resolves.toEqual({ kind: "outside" });
    expect(await readdir(elsewhere)).toEqual(["Film.mkv"]);

    await rm(elsewhere, { recursive: true, force: true });
  });

  it.skipIf(process.getuid?.() === 0)("says so where it is not allowed to delete", async () => {
    await place("Locked/Film.mkv");
    await chmod(join(root, "Locked"), 0o555);

    await expect(deleteMediaFile(root, join(root, "Locked/Film.mkv"))).resolves.toEqual({
      kind: "denied",
    });

    await chmod(join(root, "Locked"), 0o755);
  });
});
