import {
  Archive,
  BookOpen,
  Captions,
  File,
  FileText,
  Film,
  Folder,
  Image,
  MusicNote,
} from "@keyline-icons/react/fill";
import type { Glyph } from "@ValenceLabs/core/components/Glyph/Glyph";
import type { FileKind } from "@ValenceLabs/core/components/FileManager/FileManager.types";

const GLYPHS: Readonly<Record<FileKind, Glyph>> = {
  folder: Folder,
  video: Film,
  audio: MusicNote,
  image: Image,
  subtitle: Captions,
  book: BookOpen,
  text: FileText,
  archive: Archive,
  file: File,
};

/**
 * The icon a kind of file is drawn with.
 *
 * @param kind - The kind of file.
 * @returns Its icon.
 */
const fileKindGlyph = (kind: FileKind): Glyph => GLYPHS[kind];

export { fileKindGlyph };
