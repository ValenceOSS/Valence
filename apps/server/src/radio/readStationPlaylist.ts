/**
 * Reads the stations out of a playlist file of them, as M3U or PLS: each address to play, with the
 * name the file gives it, or its address where it gives none. Anything that is not a web address is
 * left out.
 *
 * @param text - The file.
 * @returns The stations, in the file's order.
 */
const readStationPlaylist = (text: string): { name: string; streamUrl: string }[] => {
  const lines = text
    .replace(/^﻿/u, '')
    .split(/\r?\n/u)
    .map((line) => line.trim());
  const isWeb = (address: string) => /^https?:\/\//iu.test(address);

  if (lines.some((line) => /^\[playlist\]$/iu.test(line))) {
    const files = new Map<string, string>();
    const titles = new Map<string, string>();

    for (const line of lines) {
      const file = /^File(\d+)=(.+)$/iu.exec(line);
      const title = /^Title(\d+)=(.+)$/iu.exec(line);

      if (file?.[1] !== undefined && file[2] !== undefined) {
        files.set(file[1], file[2].trim());
      }

      if (title?.[1] !== undefined && title[2] !== undefined) {
        titles.set(title[1], title[2].trim());
      }
    }

    return [...files].flatMap(([at, address]) =>
      isWeb(address) ? [{ name: titles.get(at) ?? address, streamUrl: address }] : [],
    );
  }

  const found: { name: string; streamUrl: string }[] = [];
  let named: string | null = null;

  for (const line of lines) {
    const info = /^#EXTINF:[^,]*,(.*)$/iu.exec(line);

    if (info !== null) {
      named = info[1]?.trim() ?? null;
    } else if (line !== '' && !line.startsWith('#')) {
      if (isWeb(line)) {
        found.push({ name: named === null || named === '' ? line : named, streamUrl: line });
      }

      named = null;
    }
  }

  return found;
};

export { readStationPlaylist };
