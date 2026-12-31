import { describe, expect, it } from "vitest";
import { readStationPlaylist } from "@ValenceServer/radio/readStationPlaylist";

describe("readStationPlaylist", () => {
  it("reads the streams of a PLS playlist, named by their titles", () => {
    expect(
      readStationPlaylist(
        "[playlist]\nFile1=https://example.test/a\nTitle1=Station A\nFile2=https://example.test/b\nFile3=not a stream\nNumberOfEntries=3",
      ),
    ).toEqual([
      { name: "Station A", streamUrl: "https://example.test/a" },
      { name: "https://example.test/b", streamUrl: "https://example.test/b" },
    ]);
  });

  it("reads the streams of an M3U playlist, named by the line before each", () => {
    expect(
      readStationPlaylist(
        "﻿#EXTM3U\r\n#EXTINF:-1,Station A\r\nhttps://example.test/a\r\n#EXTINF:-1,\r\nhttps://example.test/b\r\nlocal/file.mp3\r\nhttp://example.test/c",
      ),
    ).toEqual([
      { name: "Station A", streamUrl: "https://example.test/a" },
      { name: "https://example.test/b", streamUrl: "https://example.test/b" },
      { name: "http://example.test/c", streamUrl: "http://example.test/c" },
    ]);
  });

  it("reads nothing from a playlist with no streams", () => {
    expect(readStationPlaylist("")).toEqual([]);
  });
});
