import { describe, expect, it } from "vitest";
import { sortTorrentFiles } from "@ValenceRequests/downloads/sortTorrentFiles";

/**
 * A torrent's files, numbered in the order given.
 */
const filesOf = (...names: string[]) => names.map((name, index) => ({ index, name }));

describe("sortTorrentFiles", () => {
  it("keeps a film and its subtitles, and leaves out notes, pictures, links and samples", () => {
    expect(
      sortTorrentFiles(
        filesOf(
          "Dune (2021)/Dune.2021.1080p.mkv",
          "Dune (2021)/Dune.2021.1080p.en.srt",
          "Dune (2021)/Sample/dune-sample.mkv",
          "Dune (2021)/QUOKKA.txt",
          "Dune (2021)/poster.jpg",
          "Dune (2021)/Visit us.url",
          "Dune (2021)/Manual.pdf",
        ),
        "movies",
      ),
    ).toEqual({
      unwanted: [2, 3, 4, 5, 6],
      program: null,
      hasWanted: true,
      videos: ["Dune (2021)/Dune.2021.1080p.mkv"],
      tracks: [],
    });
  });

  it("keeps an album’s tracks and its cover", () => {
    expect(
      sortTorrentFiles(
        filesOf("The Wall/01 - In the Flesh.flac", "The Wall/cover.jpg", "The Wall/rip.log"),
        "music",
      ),
    ).toEqual({
      unwanted: [2],
      program: null,
      hasWanted: true,
      videos: [],
      tracks: ["The Wall/01 - In the Flesh.flac"],
    });
  });

  it("keeps a book, a PDF among them", () => {
    expect(sortTorrentFiles(filesOf("Dune.epub", "Dune.pdf", "info.nfo"), "books")).toEqual({
      unwanted: [2],
      program: null,
      hasWanted: true,
      videos: [],
      tracks: [],
    });
  });

  it("keeps an audiobook with its cover and cue sheet, leaving its notes and checksums", () => {
    expect(
      sortTorrentFiles(
        filesOf(
          "Dune/Dune.m4b",
          "Dune/cover.jpg",
          "Dune/Dune.cue",
          "Dune/Dune.sfv",
          "Dune/Dune.nfo",
        ),
        "books",
      ),
    ).toEqual({ unwanted: [3, 4], program: null, hasWanted: true, videos: [], tracks: [] });
  });

  it("keeps an audiobook of one track a chapter", () => {
    expect(
      sortTorrentFiles(filesOf("Dune/01 Dune.mp3", "Dune/02 Dune.mp3"), "books").hasWanted,
    ).toBe(true);
  });

  it("finds nothing to file in a cover and a cue sheet alone", () => {
    expect(sortTorrentFiles(filesOf("Dune/cover.jpg", "Dune/Dune.cue"), "books").hasWanted).toBe(
      false,
    );
  });

  it("names the program in a torrent that passes for a film", () => {
    expect(
      sortTorrentFiles(filesOf("Dune.2021.1080p.mkv.exe", "Codec/Install.bat"), "movies"),
    ).toEqual({
      unwanted: [0, 1],
      program: "Dune.2021.1080p.mkv.exe",
      hasWanted: false,
      videos: [],
      tracks: [],
    });
  });

  it("says where nothing in a torrent can be filed, as with one packed in archives", () => {
    expect(sortTorrentFiles(filesOf("Dune.rar", "Dune.r00"), "movies").hasWanted).toBe(false);
  });

  it("names the videos worth fetching, leaving out samples and subtitles", () => {
    expect(
      sortTorrentFiles(
        [
          { index: 0, name: "Dune/Dune.2021.2160p.mkv" },
          { index: 1, name: "Dune/Sample/Dune.sample.mkv" },
          { index: 2, name: "Dune/Dune.srt" },
          { index: 3, name: "Dune/Comparison 1.png" },
        ],
        "movies",
      ).videos,
    ).toEqual(["Dune/Dune.2021.2160p.mkv"]);
  });
});
