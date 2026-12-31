import { useLayoutEffect, useRef } from "react";
import { ChevronRight } from "@keyline-icons/react/fill";
import { Icon } from "@ValenceLabs/core/components/Icon/Icon";
import { Button } from "@ValenceLabs/core/components/Button/Button";
import { Spinner } from "@ValenceLabs/core/components/Spinner/Spinner";
import { cn } from "@ValenceLabs/core/functions/cn";
import { joinedCorners } from "@ValenceLabs/core/components/FileManager/joinedCorners";
import { FileGlyph } from "@ValenceLabs/core/components/FileManager/components/FileGlyph/FileGlyph";
import { TruncatedText } from "@ValenceLabs/core/components/TruncatedText/TruncatedText";
import type { FileEntry } from "@ValenceLabs/core/components/FileManager/FileManager.types";
import type { FileEntryProps } from "@ValenceLabs/core/components/FileManager/FileView.types";
import type { FileColumnsProps } from "@ValenceLabs/core/components/FileManager/components/FileColumns/FileColumns.types";

const COLUMN = "flex w-60 shrink-0 flex-col gap-px overflow-y-auto border-e border-border p-1.5";

/**
 * One line of a column: the entry's picture and name, and a chevron where it is a folder to go into.
 *
 * @param entry - The entry.
 * @param props - What makes it pressable.
 * @returns The line.
 */
const lineOf = (
  entry: FileEntry,
  {
    className,
    ...props
  }: Partial<FileEntryProps> & { pressed?: boolean | undefined; className?: string },
) => (
  <Button
    key={entry.id}
    variant="ghost"
    size="sm"
    tooltip={false}
    morph={false}
    className={cn(
      "h-8 w-full shrink-0 justify-start gap-2.5 px-2.5 font-normal [&>.v-btn-text]:contents data-drop:outline-2 data-drop:-outline-offset-2 data-drop:outline-accent active:[transform:none]!",
      className,
    )}
    {...props}
  >
    <FileGlyph entry={entry} />
    <span className="flex min-w-0 flex-1 items-baseline gap-2">
      <TruncatedText text={entry.name} keepEnd={10} className="text-start text-text" />
      {entry.note === undefined ? null : (
        <span className="flex min-w-0 shrink items-center">{entry.note}</span>
      )}
    </span>
    {entry.kind === "folder" ? (
      <Icon of={ChevronRight} size={12} tone="faint" className="shrink-0 rtl:[scale:-1_1]" />
    ) : null}
  </Button>
);

/** A folder and every folder above it side by side, a column each, the way down picked out in each, so the path can be walked back across instead of up. */
const FileColumns = ({
  entries,
  entryProps,
  above,
  current,
  onNavigate,
  labels,
}: FileColumnsProps) => {
  const row = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    const el = row.current;

    if (el !== null) {
      el.scrollLeft = getComputedStyle(el).direction === "rtl" ? -el.scrollWidth : el.scrollWidth;
    }
  }, [current, above.length]);

  return (
    <div ref={row} className="flex min-h-0 flex-1 overflow-x-auto">
      {above.map((level, index) => {
        const openId = above[index + 1]?.id ?? current;

        return (
          <div key={level.id} className={COLUMN}>
            {level.loading === true ? (
              <Spinner center="area" size="sm" label={labels.loading} />
            ) : (
              level.entries.map((entry) =>
                lineOf(entry, {
                  pressed: entry.id === openId || undefined,
                  disabled: entry.disabled,
                  tabIndex: -1,
                  onClick: () => {
                    if (entry.kind === "folder") onNavigate(entry.id);
                  },
                }),
              )
            )}
          </div>
        );
      })}
      <div className={COLUMN} data-current="">
        {entries.map((entry, index) =>
          lineOf(entry, {
            ...entryProps(entry),
            className: joinedCorners(entries, index, entryProps),
          }),
        )}
      </div>
      <div className="min-w-8 flex-1" />
    </div>
  );
};

FileColumns.displayName = "FileColumns";

export { FileColumns };
