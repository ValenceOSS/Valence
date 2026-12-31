import { mkdtemp, readFile, stat, writeFile, link } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { parseFile } from "music-metadata";
import { describe, expect, it } from "vitest";
import { aFlacFile } from "@ValenceCore/testing/aFlacFile";
import { tagAsAsked } from "@ValenceRequests/mediaRequests/tagAsAsked";
import type { AskedTags } from "@ValenceRequests/mediaRequests/AskedTags";

const HOMEWORK: AskedTags = {
  title: "Da Funk",
  album: "Homework",
  albumArtist: "Daft Punk",
  date: "1997-01-17",
  releaseGroupId: "00054665-89fb-3c3d-9a1d-6e9c8a8e0b1a",
  recordingId: "1f4c3f2a-5b6c-4d7e-8f90-a1b2c3d4e5f6",
  trackNumber: 4,
  discNumber: null,
};

/**
 * Writes a FLAC with the given comments to a folder of its own.
 *
 * @param comments - Each comment, as `KEY=value`.
 * @returns Where it was written.
 */
const writeFlac = async (comments: readonly string[]): Promise<string> => {
  const path = join(await mkdtemp(join(tmpdir(), "valence-tag-")), "track.flac");

  await writeFile(path, aFlacFile(comments));

  return path;
};

/**
 * The Vorbis comment Valence keeps a file's first tags in, read back.
 *
 * @param path - The file.
 * @returns What it holds, or null where there is none.
 */
const originalOf = async (path: string): Promise<string | null> => {
  const meta = await parseFile(path, { duration: false });
  const kept = meta.native.vorbis?.find((tag) => tag.id === "VALENCE_ORIGINAL");

  return typeof kept?.value === "string" ? kept.value : null;
};

describe("tagAsAsked", () => {
  it("tags a song from a compilation as the album asked for, keeping what it said before", async () => {
    const path = await writeFlac([
      "TITLE=Da Funk",
      "ARTIST=Daft Punk",
      "ALBUM=Musique, Volume 1",
      "ALBUMARTIST=Daft Punk",
      "DATE=2006-04-03",
      "TRACKNUMBER=2",
      "GENRE=House",
      "MUSICBRAINZ_ALBUMID=11111111-1111-4111-8111-111111111111",
      "MUSICBRAINZ_RELEASEGROUPID=22222222-2222-4222-8222-222222222222",
    ]);

    expect(await tagAsAsked(path, HOMEWORK, false)).toBe(true);

    const { common } = await parseFile(path, { duration: false });

    expect(common).toMatchObject({
      title: "Da Funk",
      artist: "Daft Punk",
      album: "Homework",
      date: "1997-01-17",
      trackNumber: 4,
      genres: ["House"],
      mbReleaseGroupId: HOMEWORK.releaseGroupId,
      mbRecordingId: HOMEWORK.recordingId,
    });
    expect(common.mbReleaseId).toBeUndefined();
    expect(JSON.parse((await originalOf(path)) ?? "{}")).toEqual({
      album: "Musique, Volume 1",
      date: "2006-04-03",
      trackNumber: 2,
      mbReleaseGroupId: "22222222-2222-4222-8222-222222222222",
      mbReleaseId: "11111111-1111-4111-8111-111111111111",
    });
  });

  it("keeps the first tags it noted when a file is tagged again", async () => {
    const path = await writeFlac(["TITLE=Da Funk", "ALBUM=Musique, Volume 1", "DATE=2006"]);

    await tagAsAsked(path, HOMEWORK, false);
    await tagAsAsked(path, { ...HOMEWORK, album: "Homework (Deluxe)" }, false);

    expect((await parseFile(path, { duration: false })).common.album).toBe("Homework (Deluxe)");
    expect(JSON.parse((await originalOf(path)) ?? "{}")).toMatchObject({
      album: "Musique, Volume 1",
      date: "2006",
    });
  });

  it("leaves a file that already says what was asked alone, writing nothing", async () => {
    const path = await writeFlac([
      "TITLE=Da Funk",
      "ALBUM=Homework",
      "ALBUMARTIST=Daft Punk",
      "DATE=1997-01-17",
      "TRACKNUMBER=4",
      `MUSICBRAINZ_RELEASEGROUPID=${HOMEWORK.releaseGroupId ?? ""}`,
      `MUSICBRAINZ_TRACKID=${HOMEWORK.recordingId ?? ""}`,
    ]);
    const before = await readFile(path);

    expect(await tagAsAsked(path, HOMEWORK, false)).toBe(false);
    expect(await readFile(path)).toEqual(before);
  });

  it("leaves a file still linked to a download that keeps seeding it as it is, rather than copy it", async () => {
    const seeding = await writeFlac(["ALBUM=Musique, Volume 1"]);
    const filed = join(await mkdtemp(join(tmpdir(), "valence-tag-")), "track.flac");

    await link(seeding, filed);

    expect(await tagAsAsked(filed, HOMEWORK, true)).toBe(false);
    expect((await parseFile(filed, { duration: false })).common.album).toBe("Musique, Volume 1");
    expect((await stat(seeding)).ino).toBe((await stat(filed)).ino);
  });

  it("tags a file still linked to a download that keeps nothing, leaving the download’s copy", async () => {
    const downloaded = await writeFlac(["ALBUM=Musique, Volume 1"]);
    const filed = join(await mkdtemp(join(tmpdir(), "valence-tag-")), "track.flac");

    await link(downloaded, filed);

    expect(await tagAsAsked(filed, HOMEWORK, false)).toBe(true);
    expect((await parseFile(filed, { duration: false })).common.album).toBe("Homework");
    expect((await parseFile(downloaded, { duration: false })).common.album).toBe(
      "Musique, Volume 1",
    );
  });

  it("leaves a date of the same year alone, and changes one of another year", async () => {
    const sameYear = await writeFlac([
      "TITLE=Da Funk",
      "ALBUM=Homework",
      "ALBUMARTIST=Daft Punk",
      "DATE=1997",
      "TRACKNUMBER=4",
      `MUSICBRAINZ_RELEASEGROUPID=${HOMEWORK.releaseGroupId ?? ""}`,
      `MUSICBRAINZ_TRACKID=${HOMEWORK.recordingId ?? ""}`,
    ]);
    const otherYear = await writeFlac(["TITLE=Da Funk", "DATE=2006-04-03"]);

    expect(await tagAsAsked(sameYear, HOMEWORK, false)).toBe(false);
    expect(await tagAsAsked(otherYear, HOMEWORK, false)).toBe(true);
    expect((await parseFile(otherYear, { duration: false })).common.date).toBe("1997-01-17");
  });

  it("tags a song’s disc, noting the disc it had", async () => {
    const path = await writeFlac(["TITLE=Da Funk", "DISCNUMBER=1", "DISCTOTAL=1"]);

    await tagAsAsked(path, { ...HOMEWORK, discNumber: 2 }, false);

    expect((await parseFile(path, { duration: false })).common.discNumber).toBe(2);
    expect(JSON.parse((await originalOf(path)) ?? "{}")).toMatchObject({
      discNumber: 1,
      discTotal: 1,
    });
  });

  it("leaves alone a file it cannot write or read", async () => {
    const folder = await mkdtemp(join(tmpdir(), "valence-tag-"));
    const aiff = join(folder, "track.aiff");
    const broken = join(folder, "track.flac");

    await writeFile(aiff, "FORM");
    await writeFile(broken, "not a flac");

    expect(await tagAsAsked(aiff, HOMEWORK, false)).toBe(false);
    expect(await tagAsAsked(broken, HOMEWORK, false)).toBe(false);
  });

  it("leaves alone an MP3 whose tag is older than ID3v2.4", async () => {
    const path = join(await mkdtemp(join(tmpdir(), "valence-tag-")), "track.mp3");
    const title = Buffer.concat([Buffer.from([0]), Buffer.from("Da Funk")]);
    const frame = Buffer.concat([
      Buffer.from("TIT2"),
      Buffer.from([0, 0, 0, title.length, 0, 0]),
      title,
    ]);

    await writeFile(
      path,
      Buffer.concat([Buffer.from([0x49, 0x44, 0x33, 3, 0, 0, 0, 0, 0, frame.length]), frame]),
    );

    const before = await readFile(path);

    expect(await tagAsAsked(path, HOMEWORK, false)).toBe(false);
    expect(await readFile(path)).toEqual(before);
  });

  it("notes the track total it takes off with a song’s place", async () => {
    const path = await writeFlac(["TRACKNUMBER=2", "TRACKTOTAL=20"]);

    await tagAsAsked(path, HOMEWORK, false);

    expect((await parseFile(path, { duration: false })).common.trackTotal).toBeUndefined();
    expect(JSON.parse((await originalOf(path)) ?? "{}")).toMatchObject({
      trackNumber: 2,
      trackTotal: 20,
    });
  });
});
