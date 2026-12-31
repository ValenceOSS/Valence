import type { FileKind } from "@ValenceLabs/core/components/FileManager/FileManager.types";

const KINDS: Readonly<Record<string, FileKind>> = {
  mkv: "video",
  mp4: "video",
  m4v: "video",
  avi: "video",
  mov: "video",
  webm: "video",
  ts: "video",
  m2ts: "video",
  wmv: "video",
  mpg: "video",
  mpeg: "video",
  flv: "video",
  iso: "video",
  flac: "audio",
  mp3: "audio",
  m4a: "audio",
  m4b: "audio",
  aac: "audio",
  ogg: "audio",
  opus: "audio",
  wav: "audio",
  alac: "audio",
  wma: "audio",
  aiff: "audio",
  jpg: "image",
  jpeg: "image",
  png: "image",
  webp: "image",
  gif: "image",
  avif: "image",
  bmp: "image",
  tbn: "image",
  srt: "subtitle",
  ass: "subtitle",
  ssa: "subtitle",
  vtt: "subtitle",
  sub: "subtitle",
  idx: "subtitle",
  sup: "subtitle",
  epub: "book",
  pdf: "book",
  mobi: "book",
  azw3: "book",
  cbz: "book",
  cbr: "book",
  nfo: "text",
  txt: "text",
  md: "text",
  json: "text",
  xml: "text",
  log: "text",
  cue: "text",
  zip: "archive",
  rar: "archive",
  "7z": "archive",
  tar: "archive",
  gz: "archive",
};

/**
 * What kind of thing a library entry is, for the picture a file manager draws it with: a folder, or
 * a file told by its extension.
 *
 * @param name - The entry's name.
 * @param isFolder - Whether it is a folder.
 * @returns Its kind.
 */
const fileKindOf = (name: string, isFolder: boolean): FileKind => {
  if (isFolder) return "folder";
  const dot = name.lastIndexOf(".");
  return dot < 0 ? "file" : (KINDS[name.slice(dot + 1).toLowerCase()] ?? "file");
};

export { fileKindOf };
