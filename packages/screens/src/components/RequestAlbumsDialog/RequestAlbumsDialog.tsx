import { useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { Callout } from '@ValenceUI/Callout';
import { CouldNotRead } from '@ValenceUI/CouldNotRead';
import { Dialog } from '@ValenceUI/Dialog';
import { DialogContent } from '@ValenceUI/DialogContent';
import { DialogFooter } from '@ValenceUI/DialogFooter';
import { DialogTitle } from '@ValenceUI/DialogTitle';
import { SegmentedRow } from '@ValenceUI/SegmentedRow';
import { Spinner } from '@ValenceUI/Spinner';
import { Switch } from '@ValenceUI/Switch';
import { notify } from '@ValenceUI/notify';
import { requestsQueries } from '@ValenceClient/query/requestsQueries';
import { askForEveryAlbum } from '@ValenceClient/requests/askForEveryAlbum';
import { askForEverySong } from '@ValenceClient/requests/askForEverySong';
import { useMayRequestSongs } from '@ValenceClient/requests/useMayRequestSongs';
import { describeStanding } from '@ValenceClient/requests/describeStanding';
import { MusicArtwork } from '@ValenceScreens/components/MusicArtwork/MusicArtwork';
import { MissingSongList } from './components/MissingSongList/MissingSongList';
import { toggledIn } from './toggledIn';
import type { RequestAlbumsDialogProps } from './RequestAlbumsDialog.types';
import { say } from '@ValenceI18n/say';
import { sayCount } from '@ValenceI18n/sayCount';

/**
 * Requests a set of albums all at once: each with its cover, its artist and how many of the songs
 * wanted are on it, and a switch, on wherever it can be asked for, beside what stands in the way of
 * any that cannot — in the library already, requested already, or not found. Nothing can be
 * requested until every album has been looked for. Switch off any not wanted; requesting asks for
 * every album switched on, at the server's quality for music, by the same rules as asking for one.
 * Where the songs wanted are given and the server can fetch a song on its own, it offers them first,
 * each to be asked for by itself; any that cannot be found on its own is said so, and its album is
 * offered instead.
 *
 * @param title - What the dialog is called.
 * @param detail - The line beneath, saying where the albums come from.
 * @param albums - The albums, or nothing while they are first being read.
 * @param songs - The songs wanted, to ask for one by one where the server can.
 * @param isMatching - Whether any is still being looked for.
 * @param failure - Why they could not be read, and how to try again, or nothing.
 * @param isOpen - Whether it is showing.
 * @param onClose - Told it was dismissed, or the albums requested.
 */
const RequestAlbumsDialog = ({
  title,
  detail,
  albums,
  songs = [],
  isMatching,
  failure,
  isOpen,
  onClose,
}: RequestAlbumsDialogProps) => {
  const cache = useQueryClient();
  const maySongs = useMayRequestSongs() && songs.length > 0;
  const [choice, setChoice] = useState<'songs' | 'albums'>('songs');
  const [leftOut, setLeftOut] = useState<ReadonlySet<string>>(new Set());
  const [songsLeftOut, setSongsLeftOut] = useState<ReadonlySet<string>>(new Set());
  const [isAsking, setIsAsking] = useState(false);
  const [songsDone, setSongsDone] = useState<number | null>(null);
  const [notAlone, setNotAlone] = useState(0);
  const isSongs = maySongs && choice === 'songs';
  const songsTicked = songs.filter((one) => !songsLeftOut.has(one.key));
  const shown = albums ?? [];
  const ticked = [
    ...new Set(
      shown.flatMap((album) =>
        album.found !== null && album.found.standing.status === 'askable' && !leftOut.has(album.key)
          ? [album.found.id]
          : [],
      ),
    ),
  ];
  const looking = shown.filter((album) => !album.isMatched).length;

  const send = () => {
    setIsAsking(true);

    void askForEveryAlbum(ticked, null).then(({ asked, refused }) => {
      setIsAsking(false);
      void cache.invalidateQueries({ queryKey: requestsQueries.key });

      if (asked > 0) {
        notify.worked(sayCount('common.count.albumsRequested', asked));
      }

      if (refused > 0) {
        notify.failed(sayCount('common.count.albumsCouldNotBeRequested', refused));
      }

      onClose();
    });
  };

  const sendSongs = () => {
    setSongsDone(0);

    void askForEverySong(
      songsTicked.map((one) => one.song),
      setSongsDone,
    ).then((outcome) => {
      setSongsDone(null);
      void cache.invalidateQueries({ queryKey: requestsQueries.key });

      if (outcome.asked > 0) {
        notify.worked(sayCount('common.count.songsRequested', outcome.asked));
      }

      if (outcome.refused > 0) {
        notify.failed(sayCount('common.count.songsCouldNotBeRequested', outcome.refused));
      }

      if (outcome.notAlone.length === 0) {
        onClose();

        return;
      }

      setNotAlone(outcome.notAlone.length);
      setChoice('albums');
    });
  };

  return (
    <Dialog label={title} isOpen={isOpen} onClose={onClose}>
      <DialogTitle
        title={title}
        detail={isSongs ? say('common.requestsEachMissingSongOnItsOwn') : detail}
      />

      <DialogContent className="flex flex-col gap-4">
        {maySongs ? (
          <SegmentedRow
            label={say('common.songsOrWholeAlbums')}
            size="sm"
            items={[
              { id: 'songs', label: say('common.songs2') },
              { id: 'albums', label: say('client.music.levellingChoices.wholeAlbums') },
            ]}
            value={choice}
            onSelect={(id) => {
              setChoice(id === 'albums' ? 'albums' : 'songs');
            }}
          />
        ) : null}

        {!isSongs && notAlone > 0 ? (
          <Callout title={sayCount('common.count.songsNotFoundOnTheirOwn', notAlone)} />
        ) : null}

        {isSongs ? (
          <MissingSongList
            songs={songs}
            leftOut={songsLeftOut}
            isAsking={songsDone !== null}
            onToggle={(key) => {
              setSongsLeftOut((before) => toggledIn(before, key));
            }}
          />
        ) : failure !== null ? (
          <CouldNotRead
            said={failure.said}
            isTryingAgain={failure.isTryingAgain}
            onTryAgain={failure.onTryAgain}
          />
        ) : albums === undefined ? (
          <Spinner
            size="sm"
            label={say('screens.missingSongDialog.lookingForItsAlbum')}
            isCentered
          />
        ) : (
          <ul className="flex flex-col gap-1">
            {shown.map((album) => {
              const { found } = album;
              const named = found?.title ?? album.title;
              const standing = found === null ? null : describeStanding(found.standing);

              return (
                <li key={album.key} className="flex items-center gap-3 rounded-md px-2 py-1.5">
                  <MusicArtwork
                    src={album.coverUrl ?? found?.posterUrl ?? null}
                    label={named}
                    className="size-11 shrink-0"
                  />

                  <span className="flex min-w-0 flex-1 flex-col">
                    <span className="truncate text-[0.9375rem] font-medium text-text">{named}</span>
                    <span className="truncate text-[0.8125rem] text-text-muted">
                      {[
                        found?.subtitle ?? album.artist,
                        sayCount('common.count.songs', album.songCount),
                      ].join(' · ')}
                    </span>
                  </span>

                  {!album.isMatched ? (
                    <Spinner
                      size="sm"
                      label={say('screens.missingSongDialog.lookingForItsAlbum')}
                    />
                  ) : found === null ? (
                    <span className="shrink-0 text-[0.8125rem] text-text-muted">
                      {say('common.notFound')}
                    </span>
                  ) : standing !== null ? (
                    <span className="shrink-0 text-[0.8125rem] text-text-muted">
                      {standing.label}
                    </span>
                  ) : (
                    <Switch
                      label={say('common.requestTitle', { title: named })}
                      isLabelHidden
                      isOn={!leftOut.has(album.key)}
                      disabled={isAsking}
                      onToggle={() => {
                        setLeftOut((before) => toggledIn(before, album.key));
                      }}
                    />
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </DialogContent>

      {isSongs ? (
        <DialogFooter
          note={
            songsDone === null
              ? null
              : say('common.askingForSongsDoneOfTotal', {
                  done: songsDone,
                  total: songsTicked.length,
                })
          }
          dismiss={{ onChoose: onClose }}
          confirm={{
            label: sayCount('common.count.requestSongs', songsTicked.length),
            isDisabled: songsTicked.length === 0,
            isLoading: songsDone !== null,
            onChoose: sendSongs,
          }}
        />
      ) : (
        <DialogFooter
          note={looking === 0 ? null : sayCount('common.count.stillLookingForAlbums', looking)}
          dismiss={{ onChoose: onClose }}
          confirm={{
            label: sayCount('common.count.requestAlbums', ticked.length),
            isDisabled: isMatching || ticked.length === 0,
            isLoading: isAsking,
            onChoose: send,
          }}
        />
      )}
    </Dialog>
  );
};

RequestAlbumsDialog.displayName = 'RequestAlbumsDialog';

export { RequestAlbumsDialog };
