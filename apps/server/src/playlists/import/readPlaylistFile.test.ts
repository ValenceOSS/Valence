import { describe, expect, it } from "vitest";
import { readPlaylistFile } from "@ValenceServer/playlists/import/readPlaylistFile";

describe("readPlaylistFile", () => {
  it("reads an M3U playlist from its descriptions and lengths, or else its file names", () => {
    expect(
      readPlaylistFile(
        "Road Trip.m3u8",
        "\uFEFF#EXTM3U\n#EXTINF:215,Queen - Bohemian Rhapsody\n/music/a.mp3\n/music/Queen/03 - Muse - Uprising.flac\n/music/unnamed.mp3\n#comment",
      ),
    ).toEqual({
      name: "Road Trip",
      songs: [
        { artist: "Queen", title: "Bohemian Rhapsody", album: null, seconds: 215 },
        { artist: "Muse", title: "Uprising", album: null },
      ],
      skipped: 1,
    });
  });

  it("reads a PLS playlist from its titles, or else its file names", () => {
    expect(
      readPlaylistFile(
        "list.pls",
        "[playlist]\nFile1=/music/a.mp3\nTitle1=Queen - Under Pressure\nFile2=C:\\music\\Muse - Hysteria.mp3\nFile3=/music/b.mp3\nTitle3=No Artist",
      ),
    ).toEqual({
      name: "list",
      songs: [
        { artist: "Queen", title: "Under Pressure", album: null },
        { artist: "Muse", title: "Hysteria", album: null },
      ],
      skipped: 1,
    });
  });

  it("reads an XSPF playlist, with its own name", () => {
    expect(
      readPlaylistFile(
        "exported.xml",
        `<playlist version="1"><title>Mine &amp; Yours</title><trackList>
          <track><title><![CDATA[Song One]]></title><creator>A</creator><album>Alpha</album><duration>187500</duration></track>
          <track><location>file:///music/B%20-%20Two.mp3</location></track>
          <track><title>Lost</title></track>
        </trackList></playlist>`,
      ),
    ).toEqual({
      name: "Mine & Yours",
      songs: [
        { title: "Song One", artist: "A", album: "Alpha", seconds: 188 },
        { artist: "B", title: "Two", album: null },
      ],
      skipped: 1,
    });
  });

  it("reads an exported CSV however its headings are written, taking the first artist", () => {
    expect(
      readPlaylistFile(
        "spotify.csv",
        'Track URI,Track Name,Artist Name(s),Album Name\nx,"One, Two","A, B",Alpha\ny,Solo,C,\nz,,D,Delta\n\n',
      ),
    ).toEqual({
      name: "spotify",
      songs: [
        { title: "One, Two", artist: "A", album: "Alpha" },
        { title: "Solo", artist: "C", album: null },
      ],
      skipped: 1,
    });
  });

  it("reads quotes within a CSV field, and skips every row of a CSV it cannot place", () => {
    expect(readPlaylistFile("a.csv", 'Title,Artist\n"Say ""Hi""",A').songs).toEqual([
      { title: 'Say "Hi"', artist: "A", album: null },
    ]);
    expect(readPlaylistFile("b.csv", "Foo,Bar\nx,y")).toEqual({ name: "b", songs: [], skipped: 1 });
  });
});
