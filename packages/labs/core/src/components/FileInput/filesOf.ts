const readAll = (reader: FileSystemDirectoryReader): Promise<FileSystemEntry[]> =>
  new Promise((done) => {
    const out: FileSystemEntry[] = [];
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

const isFile = (e: FileSystemEntry): e is FileSystemFileEntry => e.isFile;

const isFolder = (e: FileSystemEntry): e is FileSystemDirectoryEntry => e.isDirectory;

const walk = async (entry: FileSystemEntry): Promise<File[]> => {
  if (isFile(entry)) {
    const file = await new Promise<File | null>((done) => entry.file(done, () => done(null)));
    return file === null ? [] : [file];
  }
  if (!isFolder(entry)) return [];
  const kids = await readAll(entry.createReader());
  return (await Promise.all(kids.map(walk))).flat();
};

/** Every file dropped, opening any dropped folders all the way down. */
const filesOf = async (data: DataTransfer): Promise<File[]> => {
  const entries = [...data.items]
    .map((i) => i.webkitGetAsEntry())
    .filter((e): e is FileSystemEntry => e !== null);
  if (entries.length === 0) return [...data.files];
  return (await Promise.all(entries.map(walk))).flat();
};

export { filesOf };
