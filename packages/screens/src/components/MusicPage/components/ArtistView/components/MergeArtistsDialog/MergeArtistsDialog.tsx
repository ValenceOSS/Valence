import { useId, useMemo, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Search as SearchIcon } from '@keyline-icons/react';
import { Check as CheckFilledIcon } from '@keyline-icons/react/fill';
import { Button } from '@ValenceUI/Button';
import { Dialog } from '@ValenceUI/Dialog';
import { DialogContent } from '@ValenceUI/DialogContent';
import { DialogFooter } from '@ValenceUI/DialogFooter';
import { DialogTitle } from '@ValenceUI/DialogTitle';
import { Icon } from '@ValenceUI/Icon';
import { TextField } from '@ValenceUI/TextField';
import { notify } from '@ValenceUI/notify';
import { mergeArtists } from '@ValenceClient/admin/mergeArtists';
import { separateArtistAlias } from '@ValenceClient/admin/separateArtistAlias';
import { albumArtworkUrl, artistImageUrl } from '@ValenceClient/music/fetchMusic';
import { likelyDuplicatesOf } from '@ValenceClient/music/likelyDuplicatesOf';
import { adminQueries } from '@ValenceClient/query/adminQueries';
import { musicQueries } from '@ValenceClient/query/musicQueries';
import { MusicArtwork } from '@ValenceScreens/components/MusicArtwork/MusicArtwork';
import { watchJob } from '@ValenceScreens/components/AdminArea/scanCoordinator';
import type { MusicArtist } from '@ValenceContracts/schemas/Music';
import type { MergeArtistsDialogProps } from './MergeArtistsDialog.types';
import { say } from '@ValenceI18n/say';
import { sayCount } from '@ValenceI18n/sayCount';

const MOST_FOUND = 50;

/**
 * Splits what was typed, or a name, into the words a search compares.
 *
 * @param text - What to split.
 * @returns Its words, lower-case and without accents.
 */
const wordsOf = (text: string): string[] =>
  text
    .normalize('NFKD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase()
    .split(/[^\p{L}\p{N}]+/u)
    .filter((word) => word !== '');

/**
 * The picture an artist is drawn with: their own, or the cover of one of their albums.
 *
 * @param artist - The artist.
 * @returns The picture's address, or nothing.
 */
const pictureOf = (artist: MusicArtist): string | null =>
  artist.hasImage
    ? artistImageUrl(artist.id)
    : artist.imageAlbumId === null
      ? null
      : albumArtworkUrl(artist.imageAlbumId);

/**
 * Merges other artists of the library into one, for an administrator who knows they are the same
 * act credited differently, and separates a name merged earlier.
 *
 * Before anything is typed it offers only the artists whose names look like another way of
 * writing this one, rather than the whole library.
 *
 * @param artist - The artist the others are merged into, or nothing while it is closed.
 * @param onClose - Closes it.
 */
const MergeArtistsDialog = ({ artist, onClose }: MergeArtistsDialogProps) => {
  const cache = useQueryClient();
  const artists = useQuery({ ...musicQueries.artists(false), enabled: artist !== null });
  const aliases = useQuery({
    ...adminQueries.artistAliases(artist?.id ?? ''),
    enabled: artist !== null,
  });
  const [search, setSearch] = useState('');
  const [chosen, setChosen] = useState<ReadonlySet<string>>(new Set());
  const [isMerging, setIsMerging] = useState(false);
  const [separating, setSeparating] = useState<string | null>(null);
  const headingId = useId();
  const isSearching = wordsOf(search).length > 0;

  const others = useMemo(
    () =>
      artist === null
        ? []
        : (artists.data ?? []).filter(
            (one) => one.libraryId === artist.libraryId && one.id !== artist.id,
          ),
    [artist, artists.data],
  );
  const shown = useMemo(() => {
    const typed = wordsOf(search);

    return typed.length === 0
      ? likelyDuplicatesOf(artist?.name ?? '', others, (one) => one.name)
      : others
          .filter((one) => {
            const words = wordsOf(one.name);

            return typed.every((word) => words.some((theirs) => theirs.startsWith(word)));
          })
          .slice(0, MOST_FOUND);
  }, [artist, others, search]);

  const close = () => {
    setChosen(new Set());
    setSearch('');
    onClose();
  };

  const refresh = () => {
    void cache.invalidateQueries({ queryKey: musicQueries.key });
    void cache.invalidateQueries({
      queryKey: adminQueries.artistAliases(artist?.id ?? '').queryKey,
    });
  };

  const merge = async () => {
    if (artist === null || chosen.size === 0) {
      return;
    }

    setIsMerging(true);

    const problem = await mergeArtists(artist.id, [...chosen]);

    setIsMerging(false);

    if (problem !== null) {
      notify.failed(problem);

      return;
    }

    notify.worked(say('screens.adminArea.mergeTitles.mergedIntoName', { name: artist.name }));
    refresh();
    close();
  };

  const separate = async (name: string) => {
    if (artist === null) {
      return;
    }

    setSeparating(name);

    const answer = await separateArtistAlias(artist.id, name);

    setSeparating(null);

    if ('problem' in answer) {
      notify.failed(answer.problem);

      return;
    }

    notify.worked(say('screens.musicPage.mergeArtistsDialog.nameIsSeparated', { name }));
    refresh();

    if (answer.jobId !== null) {
      void watchJob(artist.libraryId, 'library.readAgain', answer.jobId).then(refresh);
    }
  };

  const toggle = (id: string) => {
    setChosen((now) => {
      const next = new Set(now);

      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }

      return next;
    });
  };

  const merged = aliases.data ?? [];
  const title = say('screens.musicPage.mergeArtistsDialog.mergeIntoName', {
    name: artist?.name ?? '',
  });

  return (
    <Dialog label={title} isOpen={artist !== null} onClose={close}>
      <DialogTitle
        size="compact"
        title={title}
        detail={say('screens.musicPage.mergeArtistsDialog.theirAlbumsSongsAndFollowersMove')}
      />
      <DialogContent className="flex flex-col gap-3">
        <TextField
          type="search"
          label={say('screens.musicPage.mergeArtistsDialog.searchArtists')}
          isLabelHidden
          placeholder={say('screens.musicPage.mergeArtistsDialog.searchArtists')}
          icon={<Icon of={SearchIcon} size={16} />}
          hasFocusOnMount
          value={search}
          onValueChange={setSearch}
        />

        <div className="h-80 shrink-0">
          {shown.length === 0 ? (
            <p className="flex h-full items-center justify-center px-1 text-center font-body text-sm text-text-muted">
              {!isSearching
                ? say('screens.musicPage.mergeArtistsDialog.searchForTheOtherArtist')
                : say('screens.musicPage.mergeArtistsDialog.noArtistsMatch')}
            </p>
          ) : (
            <ul
              aria-label={say('screens.musicPage.mergeArtistsDialog.searchArtists')}
              className="-mx-1 flex h-full flex-col gap-0.5 overflow-y-auto"
            >
              {shown.map((other) => {
                const isChosen = chosen.has(other.id);

                return (
                  <li key={other.id}>
                    <Button
                      variant="row"
                      size="none"
                      isActive={isChosen}
                      className="w-full items-center gap-3 px-2 py-1.5"
                      onClick={() => {
                        toggle(other.id);
                      }}
                    >
                      <MusicArtwork
                        src={pictureOf(other)}
                        label={other.name}
                        shape="round"
                        className="w-10 shrink-0"
                      />
                      <span className="flex min-w-0 flex-1 flex-col text-start">
                        <span className="truncate text-sm font-medium text-text">{other.name}</span>
                        <span className="truncate font-body text-xs text-text-muted">
                          {[
                            sayCount('common.count.albums', other.albumCount),
                            sayCount('common.count.songs', other.trackCount),
                          ].join(' · ')}
                        </span>
                      </span>
                      {isChosen ? (
                        <Icon of={CheckFilledIcon} size={18} className="shrink-0" />
                      ) : null}
                    </Button>
                  </li>
                );
              })}
            </ul>
          )}
        </div>

        {merged.length === 0 ? null : (
          <section
            aria-labelledby={headingId}
            className="flex flex-col gap-1 border-t border-border pt-3"
          >
            <h3 id={headingId} className="px-1 text-xs font-medium text-text-muted">
              {say('screens.musicPage.mergeArtistsDialog.alsoCreditedAs')}
            </h3>
            <ul className="flex flex-col">
              {merged.map((name) => (
                <li key={name} className="flex items-center justify-between gap-3 px-1 py-1">
                  <span className="truncate text-sm text-text">{name}</span>
                  <Button
                    variant="ghost"
                    size="xs"
                    isLoading={separating === name}
                    disabled={separating !== null}
                    aria-label={say('screens.musicPage.mergeArtistsDialog.separateName', { name })}
                    onClick={() => {
                      void separate(name);
                    }}
                  >
                    {say('screens.musicPage.mergeArtistsDialog.separate')}
                  </Button>
                </li>
              ))}
            </ul>
          </section>
        )}
      </DialogContent>
      <DialogFooter
        dismiss={{ onChoose: close }}
        confirm={{
          label: say('screens.musicPage.mergeArtistsDialog.merge'),
          isDisabled: chosen.size === 0,
          isLoading: isMerging,
          onChoose: () => {
            void merge();
          },
        }}
      />
    </Dialog>
  );
};

MergeArtistsDialog.displayName = 'MergeArtistsDialog';

export { MergeArtistsDialog };
