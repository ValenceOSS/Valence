import { FramedPicture } from "@ValenceLabs/core/components/FramedPicture/FramedPicture";
import { Icon } from "@ValenceLabs/core/components/Icon/Icon";
import { fileKindGlyph } from "@ValenceLabs/core/components/FileManager/fileKindGlyph";
import { cn } from "@ValenceLabs/core/functions/cn";
import type { FileGlyphProps } from "@ValenceLabs/core/components/FileManager/components/FileGlyph/FileGlyph.types";

const ICON_SIZES = { sm: 16, lg: 40, xl: 56 } as const;

/** A file's picture: its thumbnail where it has one, otherwise the icon of its kind, folders tinted in the accent. */
const FileGlyph = ({ entry, size = "sm" }: FileGlyphProps) =>
  entry.thumbnail !== undefined && size !== "sm" ? (
    <FramedPicture
      src={entry.thumbnail}
      frame={null}
      aspect={4 / 3}
      className="size-full rounded-thumb"
    />
  ) : (
    <span
      className={cn(
        "inline-flex shrink-0 items-center justify-center",
        entry.kind === "folder" ? "text-accent" : "text-muted",
      )}
    >
      <Icon of={fileKindGlyph(entry.kind)} size={ICON_SIZES[size]} />
    </span>
  );

FileGlyph.displayName = "FileGlyph";

export { FileGlyph };
