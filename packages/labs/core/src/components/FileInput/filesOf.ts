import type { Dropped, DroppedEntry, DroppedReader } from './FileInput.types';

const readAll = (reader: DroppedReader): Promise<DroppedEntry[]> =>
  new Promise((done) => {
    const out: DroppedEntry[] = [];
    const next = () =>
      reader.readEntries(
        (batch) => {
          if (batch.length === 0) done(out);
          else {
            out.push(...batch);
            next();
          }
        },
        () => done(out),
      );
    next();
  });

const walk = async (entry: DroppedEntry): Promise<File[]> => {
  const { file, createReader } = entry;
  if (entry.isFile && file !== undefined) {
    const got = await new Promise<File | null>((done) => file(done, () => done(null)));
    return got === null ? [] : [got];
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
