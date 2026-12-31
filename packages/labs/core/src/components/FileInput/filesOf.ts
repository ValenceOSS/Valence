import type {
  Dropped,
  DroppedEntry,
  DroppedReader,
} from "@ValenceLabs/core/components/FileInput/FileInput.types";

/**
 * Reads one batch from a folder reader, giving an empty batch if it fails.
 * @param reader - The folder's reader.
 * @returns The batch it gave.
 */
const batchOf = (reader: DroppedReader): Promise<DroppedEntry[]> =>
  new Promise((done) => {
    reader.readEntries(done, () => done([]));
  });

/**
 * Reads every entry from a folder reader, batch by batch until it gives an empty one.
 * @param reader - The folder's reader.
 * @returns Every entry in the folder.
 */
const readAll = async (reader: DroppedReader): Promise<DroppedEntry[]> => {
  const out: DroppedEntry[] = [];

  for (let batch = await batchOf(reader); batch.length > 0; batch = await batchOf(reader)) {
    out.push(...batch);
  }

  return out;
};

/**
 * Gives a dropped file the path it had inside the dropped folder, as a picked folder's files carry.
 * @param file - The file.
 * @param path - Its path from the drop, such as `/Show/Season 1/S01E01.mkv`.
 * @returns The same file, now carrying its path.
 */
const withPath = (file: File, path: string | undefined): File => {
  const relative = (path ?? "").replace(/^\//, "");

  if (relative.includes("/")) {
    Object.defineProperty(file, "webkitRelativePath", { value: relative, configurable: true });
  }

  return file;
};

const walk = async (entry: DroppedEntry): Promise<File[]> => {
  const { file, createReader } = entry;
  if (entry.isFile && file !== undefined) {
    const got = await new Promise<File | null>((done) => file(done, () => done(null)));
    return got === null ? [] : [withPath(got, entry.fullPath)];
  }
  if (!entry.isDirectory || createReader === undefined) return [];
  const kids = await readAll(createReader());
  return (await Promise.all(kids.map(walk))).flat();
};

/** Every file dropped, opening any dropped folders all the way down. */
const filesOf = async (data: Dropped): Promise<File[]> => {
  const entries = [...data.items]
    .map((i) => i.webkitGetAsEntry())
    .filter((e): e is DroppedEntry => e !== null);
  if (entries.length === 0) return [...data.files];
  return (await Promise.all(entries.map(walk))).flat();
};

export { filesOf };
