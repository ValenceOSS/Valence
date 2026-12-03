import { Button } from '@ValenceUI/Button';
import { Dialog } from '@ValenceUI/Dialog';
import { DialogContent } from '@ValenceUI/DialogContent';
import { DialogFooter } from '@ValenceUI/DialogFooter';
import { DialogTitle } from '@ValenceUI/DialogTitle';
import { say } from '@ValenceI18n/say';
import type { MixAlbumsDialogProps } from './MixAlbumsDialog.types';

/**
 * Asks which album to request, for a mix none of whose songs are in the library yet and whose songs
 * come from more than one album: each album with its cover and artist, the one chosen going on to
 * be found in the catalogue and requested.
 *
 * @param albums - The albums the mix's songs come from.
 * @param isOpen - Whether it is open.
 * @param onClose - Told to close.
 * @param onChoose - Told which album was chosen, by one of its songs.
 */
const MixAlbumsDialog = ({ albums, isOpen, onClose, onChoose }: MixAlbumsDialogProps) => (
  <Dialog label={say('screens.mixAlbumsDialog.requestAnAlbum')} isOpen={isOpen} onClose={onClose}>
    <DialogTitle
      title={say('screens.mixAlbumsDialog.requestAnAlbum')}
      detail={say('screens.mixAlbumsDialog.noneOfThisMixIsInYourLibrary')}
    />

    <DialogContent>
      <ul className="flex flex-col gap-1">
        {albums.map((album) => (
          <li key={album.key}>
            <Button
              variant="ghost"
              size="none"
              className="flex w-full items-center gap-3 rounded-md p-2 text-start"
              onClick={() => {
                onChoose(album.song);
              }}
            >
              <span className="size-12 shrink-0 overflow-hidden rounded-sm bg-surface-raised">
                {album.coverUrl === null ? null : (
                  <img
                    src={album.coverUrl}
                    alt=""
                    loading="lazy"
                    className="h-full w-full object-cover"
                  />
                )}
              </span>
              <span className="flex min-w-0 flex-col">
                <span className="truncate text-sm text-text">{album.album}</span>
                <span className="truncate text-sm text-text-muted">{album.artist}</span>
              </span>
            </Button>
          </li>
        ))}
      </ul>
    </DialogContent>

    <DialogFooter dismiss={{ onChoose: onClose }} />
  </Dialog>
);

MixAlbumsDialog.displayName = 'MixAlbumsDialog';

export { MixAlbumsDialog };
