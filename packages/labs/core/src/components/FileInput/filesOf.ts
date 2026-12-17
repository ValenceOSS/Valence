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

/** Whether a file matches an accept list such as "image/*,.srt". */
const accepts = (file: File, accept: string | undefined) => {
  if (accept === undefined || accept.trim() === '') return true;
  return accept
    .split(',')
    .map((a) => a.trim().toLowerCase())
    .some((a) =>
      a.startsWith('.')
        ? file.name.toLowerCase().endsWith(a)
        : a.endsWith('/*')
          ? file.type.startsWith(a.slice(0, -1))
          : file.type === a,
    );
};

/** A file's size in the reader's own units, such as 2.4 MB. */
const sizeOf = (bytes: number) => {
  const units = ['byte', 'kilobyte', 'megabyte', 'gigabyte'] as const;
  const step = Math.min(
    units.length - 1,
    Math.floor(Math.log(Math.max(bytes, 1)) / Math.log(1000)),
  );
  return new Intl.NumberFormat(undefined, {
    style: 'unit',
    unit: units[step],
    unitDisplay: 'narrow',
    maximumFractionDigits: step === 0 ? 0 : 1,
  }).format(bytes / 1000 ** step);
};

export { accepts, filesOf, sizeOf };
