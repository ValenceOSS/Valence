import type { ImportedList, ImportedSong } from "@ValenceServer/playlists/import/ImportedSong";
import { secondsOf } from "@ValenceServer/playlists/import/secondsOf";
import { seconds } from "@ValenceServer/playlists/import/seconds";

const BY = /\s+[-–—]\s+/u;

/**
 * A song named by "Artist - Title", as a playlist line or a file's name often does, or by its title
 * alone where there is no artist to tell apart.
 *
 * @param named - The name.
 * @returns The song, or null where it names nothing.
 */
const songNamed = (named: string): ImportedSong | null => {
  const clean = named.trim();
  const split = clean.search(BY);

  if (clean === "") {
    return null;
  }

  return split === -1
    ? null
    : {
        artist: clean.slice(0, split).trim(),
        title: clean.slice(split).replace(BY, "").trim(),
        album: null,
      };
};

/**
 * A song from where a file sits, by its file name without its folders or extension.
 *
 * @param path - The path or address.
 * @returns The song, or null where its name says too little.
 */
const songAt = (path: string): ImportedSong | null => {
  const name = decodeURIComponent(path.split(/[\\/]/u).at(-1) ?? "").replace(
    /\.[a-z0-9]{2,5}$/iu,
    "",
  );

  return songNamed(name.replace(/^\d{1,3}[\s.-]+/u, ""));
};

/**
 * Reads the songs of an M3U or M3U8 playlist: by the artist, title and length its extended lines
 * give, or by each file's name where it gives none.
 *
 * @param lines - The file's lines.
 * @returns The list.
 */
const readM3u = (lines: readonly string[]): ImportedList => {
  const songs: ImportedSong[] = [];
  let skipped = 0;
  let described: ImportedSong | null = null;

  for (const line of lines) {
    const info = /^#EXTINF:([^,]*),(.*)$/iu.exec(line);

    if (info !== null) {
      const named = songNamed(info[2] ?? "");

      described =
        named === null
          ? null
          : { ...named, ...seconds(secondsOf(Number.parseFloat(info[1] ?? ""))) };
    } else if (line !== "" && !line.startsWith("#")) {
      const song = described ?? songAt(line);

      if (song === null) {
        skipped += 1;
      } else {
        songs.push(song);
      }

      described = null;
    }
  }

  return { name: null, songs, skipped };
};

/**
 * Reads the songs of a PLS playlist: by each entry's title, or its file's name.
 *
 * @param lines - The file's lines.
 * @returns The list.
 */
const readPls = (lines: readonly string[]): ImportedList => {
  const files = new Map<string, string>();
  const titles = new Map<string, string>();

  for (const line of lines) {
    const file = /^File(\d+)=(.+)$/iu.exec(line);
    const title = /^Title(\d+)=(.+)$/iu.exec(line);

    if (file?.[1] !== undefined && file[2] !== undefined) {
      files.set(file[1], file[2]);
    }

    if (title?.[1] !== undefined && title[2] !== undefined) {
      titles.set(title[1], title[2]);
    }
  }

  const read = [...files].map(([at, path]) => {
    const title = titles.get(at);

    return (title === undefined ? null : songNamed(title)) ?? songAt(path);
  });

  return {
    name: null,
    songs: read.flatMap((song) => (song === null ? [] : [song])),
    skipped: read.filter((song) => song === null).length,
  };
};

/**
 * The text of the first element of a name in a piece of XML.
 *
 * @param xml - The piece.
 * @param name - The element.
 * @returns Its text, or null.
 */
const textOf = (xml: string, name: string): string | null => {
  const found = new RegExp(`<${name}(?:\\s[^>]*)?>([\\s\\S]*?)</${name}>`, "iu").exec(xml)?.[1];
  const text = found
    ?.replace(/<!\[CDATA\[([\s\S]*?)\]\]>/gu, "$1")
    .replace(/&amp;/gu, "&")
    .replace(/&lt;/gu, "<")
    .replace(/&gt;/gu, ">")
    .replace(/&quot;/gu, '"')
    .replace(/&apos;/gu, "'")
    .trim();

  return text === undefined || text === "" ? null : text;
};

/**
 * Reads the songs of an XSPF playlist: by each track's title, creator, album and length, or its
 * file's name.
 *
 * @param xml - The file.
 * @returns The list.
 */
const readXspf = (xml: string): ImportedList => {
  const tracks = [...xml.matchAll(/<track[\s>][\s\S]*?<\/track>/giu)].map(([track]) => {
    const title = textOf(track, "title");
    const artist = textOf(track, "creator");
    const location = textOf(track, "location");

    return title !== null && artist !== null
      ? {
          title,
          artist,
          album: textOf(track, "album"),
          ...seconds(secondsOf(Number.parseFloat(textOf(track, "duration") ?? ""), 1000)),
        }
      : location === null
        ? null
        : songAt(location);
  });
  const head = xml.split(/<trackList[\s>]/iu)[0] ?? "";

  return {
    name: textOf(head, "title"),
    songs: tracks.flatMap((song) => (song === null ? [] : [song])),
    skipped: tracks.filter((song) => song === null).length,
  };
};

/**
 * Splits a line of CSV into its fields, keeping commas and doubled quotes inside quoted ones.
 *
 * @param line - The line.
 * @returns The fields.
 */
const fieldsOf = (line: string): string[] => {
  const fields: string[] = [];
  let field = "";
  let isQuoted = false;

  for (let at = 0; at < line.length; at += 1) {
    const char = line[at];

    if (isQuoted && char === '"' && line[at + 1] === '"') {
      field += '"';
      at += 1;
    } else if (char === '"') {
      isQuoted = !isQuoted;
    } else if (char === "," && !isQuoted) {
      fields.push(field);
      field = "";
    } else {
      field += char ?? "";
    }
  }

  fields.push(field);

  return fields.map((one) => one.trim());
};

/**
 * Reads the songs of a CSV file of them, such as an export of a Spotify playlist: the columns for
 * the title, the artist and the album are found by their headings.
 *
 * @param lines - The file's lines.
 * @returns The list.
 */
const readCsv = (lines: readonly string[]): ImportedList => {
  const [head = "", ...rows] = lines.filter((line) => line.trim() !== "");
  const headings = fieldsOf(head).map((heading) => heading.toLowerCase().replace(/[^a-z]/gu, ""));
  const column = (...names: string[]) =>
    headings.findIndex((heading) =>
      names.some((name) => heading === name || heading.startsWith(name)),
    );
  const title = column("trackname", "title", "song", "name");
  const artist = column("artistname", "artist");
  const album = column("albumname", "album");
  const read = rows.map((row) => {
    const fields = fieldsOf(row);
    const named = fields[title]?.trim() ?? "";
    const by = (fields[artist] ?? "").split(/[,;]/u)[0]?.trim() ?? "";

    return title === -1 || artist === -1 || named === "" || by === ""
      ? null
      : { title: named, artist: by, album: album === -1 ? null : (fields[album] ?? null) || null };
  });

  return {
    name: null,
    songs: read.flatMap((song) => (song === null ? [] : [song])),
    skipped: read.filter((song) => song === null).length,
  };
};

/**
 * Reads the songs of a playlist file of any kind people export: M3U or M3U8, PLS, XSPF, or CSV,
 * told apart by the file's name and what it holds. Lines that name no song are counted rather than
 * dropped silently.
 *
 * @param fileName - What the file is called.
 * @param text - What it holds.
 * @returns The list, named for the file where it names itself nothing.
 */
const readPlaylistFile = (fileName: string, text: string): ImportedList => {
  const clean = text.replace(/^﻿/u, "");
  const lines = clean.split(/\r?\n/u).map((line) => line.trim());
  const extension = /\.([a-z0-9]+)$/iu.exec(fileName)?.[1]?.toLowerCase() ?? "";
  const read =
    extension === "xspf" || /<playlist[\s>][\s\S]*<trackList/iu.test(clean)
      ? readXspf(clean)
      : extension === "pls" || lines.some((line) => /^\[playlist\]$/iu.test(line))
        ? readPls(lines)
        : extension === "csv"
          ? readCsv(lines)
          : readM3u(lines);

  return { ...read, name: read.name ?? fileName.replace(/\.[a-z0-9]+$/iu, "") };
};

export { readPlaylistFile };
