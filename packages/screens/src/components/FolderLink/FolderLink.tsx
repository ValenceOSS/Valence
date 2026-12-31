import { FolderOpen as FolderOpenIcon } from "@keyline-icons/react";
import { Button } from "@ValenceLabs/core/components/Button/Button";
import type { FolderLinkProps } from "@ValenceScreens/components/FolderLink/FolderLink.types";
import { t } from "@ValenceI18n/t";

/**
 * A path on the server's disk, written small beneath whatever it belongs to, that opens its folder
 * in the file manager when pressed.
 *
 * @param shown - The path as it is written.
 * @param folder - The folder it opens.
 * @param onOpen - Called with the folder to open.
 */
const FolderLink = ({ shown, folder, onOpen }: FolderLinkProps) => (
  <Button
    variant="plain"
    morph={false}
    className="max-w-full min-w-0 justify-start gap-1 underline-offset-4 [--fs:12px] pointer-fine:hover:underline"
    aria-label={t("screens.folderLink.openFolderInFiles", { folder })}
    onClick={() => {
      onOpen(folder);
    }}
    icon={FolderOpenIcon}
  >
    <span className="truncate">{shown}</span>
  </Button>
);

FolderLink.displayName = "FolderLink";

export { FolderLink };
