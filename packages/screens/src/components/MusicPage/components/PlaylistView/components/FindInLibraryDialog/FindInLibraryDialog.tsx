import { useEffect, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Search as SearchIcon, X as XIcon } from '@keyline-icons/react';
import { Button } from '@ValenceUI/Button';
import { Dialog } from '@ValenceUI/Dialog';
import { DialogContent } from '@ValenceUI/DialogContent';
import { DialogTitle } from '@ValenceUI/DialogTitle';
import { Icon } from '@ValenceUI/Icon';
import { Spinner } from '@ValenceUI/Spinner';
import { TextField } from '@ValenceUI/TextField';
import { musicQueries } from '@ValenceClient/query/musicQueries';
import type { FindInLibraryDialogProps } from './FindInLibraryDialog.types';
import { say } from '@ValenceI18n/say';

const SHORTEST_SEARCH = 2;

/**
 * Looks in the library for a song a playlist names that was not found there, starting from its
 * artist and title, so the right track can be picked and the entry linked to it by hand.
 *
 * @param song - The song looked for, or nothing while closed.
 * @param onClose - Closes it without linking anything.
 * @param onPick - Links the entry to the track picked.
 */
const FindInLibraryDialog = ({ song, onClose, onPick }: FindInLibraryDialogProps) => {
  const [query, setQuery] = useState('');
  const asked = query.trim();
  const found = useQuery({
    ...musicQueries.search(asked),
    enabled: song !== null && asked.length >= SHORTEST_SEARCH,
  });

  useEffect(() => {
    if (song !== null) {
      setQuery(`${song.artist} ${song.title}`);
    }
  }, [song]);

  const tracks = found.data?.tracks ?? [];

  return (
    <Dialog label={say('common.findInLibrary')} isOpen={song !== null} onClose={onClose}>
      <DialogTitle
        title={say('common.findInLibrary')}
        detail={
          song === null
            ? undefined
            : say('screens.playlistView.findTitleByArtist', {
                title: song.title,
                artist: song.artist,
              })
        }
      >
        <Button isIconOnly variant="ghost" label={say('common.close')} size="sm" onClick={onClose}>
          <Icon of={XIcon} size={16} />
        </Button>
      </DialogTitle>

      <DialogContent>
        <div className="flex flex-col gap-4">
          <TextField
            label={say('screens.playlistView.searchTheLibrary')}
            isLabelHidden
            type="search"
            icon={<Icon of={SearchIcon} size={16} />}
            value={query}
            onValueChange={setQuery}
            hasFocusOnMount
          />

          {found.isFetching && tracks.length === 0 ? (
            <Spinner label={say('screens.playlistView.lookingInTheLibrary')} />
          ) : tracks.length === 0 ? (
            <p className="text-sm text-text-muted">
              {say('screens.playlistView.noTrackInTheLibraryMatches')}
            </p>
          ) : (
            <ul className="flex flex-col">
              {tracks.map((track) => (
                <li key={track.id}>
                  <Button
                    variant="row"
                    size="none"
                    className="flex w-full flex-col items-start gap-0.5 px-3 py-2 text-start"
                    label={say('screens.playlistView.linkToTitle', { title: track.title })}
                    hasTooltip={false}
                    onClick={() => {
                      onPick(track);
                    }}
                  >
                    <span className="text-sm font-medium text-text">{track.title}</span>
                    <span className="text-xs text-text-muted">
                      {[track.artists.map((one) => one.name).join(', '), track.album.title]
                        .filter((part) => part !== '')
                        .join(' · ')}
                    </span>
                  </Button>
                </li>
              ))}
            </ul>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
};

FindInLibraryDialog.displayName = 'FindInLibraryDialog';

export { FindInLibraryDialog };
