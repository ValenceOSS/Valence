import type {
  FileColumn,
  FileEntry,
  FileSort,
} from "@ValenceLabs/core/components/FileManager/FileManager.types";

const NAMES = new Intl.Collator(undefined, { numeric: true, sensitivity: "base" });

/**
 * Puts a folder's entries in order, folders first as a file manager shows them, then by name,
 * size or when they changed, either way round.
 *
 * @param entries - What the folder holds.
 * @param sort - What to order by, and whether largest or latest comes first.
 * @param columns - The caller's own columns, any of which can be ordered by its value.
 * @returns The entries in that order.
 */
const sortEntries = (
  entries: readonly FileEntry[],
  sort: FileSort,
  columns: readonly FileColumn[] = [],
): FileEntry[] => {
  const valueOf = columns.find((column) => column.id === sort.by)?.sortValue;

  return [...entries].sort((one, other) => {
    const isFolder = (entry: FileEntry) => (entry.kind === "folder" ? 0 : 1);
    const byKind = isFolder(one) - isFolder(other);

    if (byKind !== 0) return byKind;

    const theirs = (entry: FileEntry) => valueOf?.(entry) ?? "";
    const by =
      valueOf !== undefined
        ? typeof theirs(one) === "number" && typeof theirs(other) === "number"
          ? Number(theirs(one)) - Number(theirs(other))
          : NAMES.compare(String(theirs(one)), String(theirs(other)))
        : sort.by === "size"
          ? (one.sizeBytes ?? -1) - (other.sizeBytes ?? -1)
          : sort.by === "changed"
            ? (one.changedAt ?? 0) - (other.changedAt ?? 0)
            : NAMES.compare(one.name, other.name);
    const tied = by === 0 ? NAMES.compare(one.name, other.name) : by;

    return sort.descending ? -tied : tied;
  });
};

export { sortEntries };
