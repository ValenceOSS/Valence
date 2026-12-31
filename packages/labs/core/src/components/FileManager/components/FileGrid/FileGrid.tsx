import { MoreHorizontal } from "@keyline-icons/react";
import { Button } from "@ValenceLabs/core/components/Button/Button";
import { ButtonMenu } from "@ValenceLabs/core/components/ButtonMenu/ButtonMenu";
import { FileGlyph } from "@ValenceLabs/core/components/FileManager/components/FileGlyph/FileGlyph";
import type { FileGridProps } from "@ValenceLabs/core/components/FileManager/components/FileGrid/FileGrid.types";

/** A folder as tiles, each a large picture of the entry — its thumbnail or its kind — over its name and size. */
const FileGrid = ({ entries, labels, entryProps, menuOf }: FileGridProps) => (
  <ul className="grid grid-cols-[repeat(auto-fill,minmax(8.5rem,1fr))] content-start gap-1 p-3">
    {entries.map((entry) => (
      <li key={entry.id} className="group/tile relative">
        <Button
          variant="ghost"
          tooltip={false}
          morph={false}
          className="h-auto w-full flex-col justify-start gap-2 p-2.5 font-normal [&>.v-btn-text]:contents data-drop:outline-2 data-drop:-outline-offset-2 data-drop:outline-accent active:[transform:none]!"
          {...entryProps(entry)}
        >
          <span className="flex aspect-[4/3] w-full items-center justify-center overflow-hidden rounded-thumb">
            <FileGlyph entry={entry} size="xl" />
          </span>
          <span className="flex w-full min-w-0 flex-col items-center gap-0.5">
            <span className="line-clamp-2 w-full text-center text-sm leading-snug [overflow-wrap:anywhere] whitespace-normal text-text">
              {entry.name}
            </span>
            <span className="text-xs text-muted tabular-nums">
              {entry.kind === "folder" ? (entry.changed ?? "") : (entry.size ?? "")}
            </span>
          </span>
        </Button>
        {menuOf === undefined ? null : (
          <span className="absolute end-2 top-2 opacity-0 transition-opacity group-focus-within/tile:opacity-100 group-hover/tile:opacity-100 [@media(hover:none)]:opacity-100">
            <Button
              variant="secondary"
              size="xs"
              icon={MoreHorizontal}
              label={labels.actionsFor(entry.name)}
            >
              <ButtonMenu align="end">{menuOf(entry)}</ButtonMenu>
            </Button>
          </span>
        )}
      </li>
    ))}
  </ul>
);

FileGrid.displayName = "FileGrid";

export { FileGrid };
