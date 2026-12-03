import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Check as CheckIcon, FileText as FileIcon } from '@keyline-icons/react';
import { Button } from '@ValenceUI/Button';
import { Dialog } from '@ValenceUI/Dialog';
import { DialogContent } from '@ValenceUI/DialogContent';
import { DialogFooter } from '@ValenceUI/DialogFooter';
import { DialogTitle } from '@ValenceUI/DialogTitle';
import { FilePicker } from '@ValenceUI/FilePicker';
import { Icon } from '@ValenceUI/Icon';
import { SegmentedRow } from '@ValenceUI/SegmentedRow';
import { Spinner } from '@ValenceUI/Spinner';
import { Switch } from '@ValenceUI/Switch';
import { TextField } from '@ValenceUI/TextField';
import { notify } from '@ValenceUI/notify';
import { importPlaylist, listListenBrainzPlaylists } from '@ValenceClient/music/importPlaylist';
import { musicQueries } from '@ValenceClient/query/musicQueries';
import type { PlaylistImportSource } from '@ValenceContracts/schemas/PlaylistImportSource';
import type { ImportPlaylistDialogProps } from './ImportPlaylistDialog.types';
import { say } from '@ValenceI18n/say';

const MOST_FILE_BYTES = 4 * 1024 * 1024;

const SOURCES = ['file', 'spotify', 'listenbrainz', 'youtube', 'csv', 'lastfm'] as const;

type Source = (typeof SOURCES)[number];

const ABOUT: Record<Source, { name: string; takes: string; about: string }> = {
  file: {
    name: say('screens.playlistImport.playlistFile'),
    takes: say('screens.playlistImport.playlistFileTakes'),
    about: say('screens.playlistImport.playlistFileAbout'),
  },
  spotify: {
    name: say('screens.playlistImport.spotify'),
    takes: say('screens.playlistImport.publicPlaylistByLink'),
    about: say('screens.playlistImport.spotifyAbout'),
  },
  listenbrainz: {
    name: say('screens.playlistImport.listenBrainz'),
    takes: say('screens.playlistImport.listenBrainzTakes'),
    about: say('screens.playlistImport.listenBrainzAbout'),
  },
  youtube: {
    name: say('screens.playlistImport.youTubeMusic'),
    takes: say('screens.playlistImport.publicPlaylistByLink'),
    about: say('screens.playlistImport.youTubeMusicAbout'),
  },
  csv: {
    name: say('screens.playlistImport.csvFile'),
    takes: say('screens.playlistImport.csvFileTakes'),
    about: say('screens.playlistImport.csvFileAbout'),
  },
  lastfm: {
    name: say('screens.playlistImport.lastFm'),
    takes: say('screens.playlistImport.lastFmTakes'),
    about: say('screens.playlistImport.lastFmAbout'),
  },
};

/**
 * Brings a playlist in from elsewhere, the places it can come from listed down the side and what
 * each needs beside them: a playlist file from another player, a public Spotify, ListenBrainz or
 * YouTube Music playlist, a CSV such as Exportify makes, or somebody's loved or most played tracks
 * on Last.fm. Any but a file can be kept in step. Songs the library does not have are kept as
 * missing, to be requested.
 *
 * @param isOpen - Whether it is open.
 * @param onClose - Told to close.
 * @param onImported - Told the playlist made, to open it.
 */
const ImportPlaylistDialog = ({ isOpen, onClose, onImported }: ImportPlaylistDialogProps) => {
  const cache = useQueryClient();
  const [source, setSource] = useState<Source>('file');
  const [file, setFile] = useState<{ name: string; text: string } | null>(null);
  const [user, setUser] = useState('');
  const [link, setLink] = useState('');
  const [lookedUp, setLookedUp] = useState('');
  const [chosen, setChosen] = useState<string | null>(null);
  const [list, setList] = useState<'loved' | 'top'>('loved');
  const [name, setName] = useState('');
  const [keepsSynced, setKeepsSynced] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const theirs = useQuery({
    queryKey: ['playlistImport', 'listenbrainz', lookedUp],
    queryFn: async () => {
      const answer = await listListenBrainzPlaylists(lookedUp);

      return answer.kind === 'answered' ? answer.value.playlists : [];
    },
    enabled: source === 'listenbrainz' && lookedUp !== '',
  });

  const isFile = source === 'file' || source === 'csv';
  const asked: PlaylistImportSource | null = isFile
    ? file === null
      ? null
      : { kind: 'file', fileName: file.name, text: file.text }
    : source === 'spotify' || source === 'youtube'
      ? /^https?:\/\/\S+$/iu.test(link.trim())
        ? { kind: source, url: link.trim() }
        : null
      : source === 'listenbrainz'
        ? chosen === null
          ? null
          : { kind: 'listenbrainz', playlistId: chosen }
        : user.trim() === ''
          ? null
          : { kind: 'lastfm', user: user.trim(), list };

  const shown = ABOUT[source];

  const finish = () => {
    setFile(null);
    setLink('');
    setChosen(null);
    setName('');
    setKeepsSynced(false);
    onClose();
  };

  return (
    <Dialog label={say('screens.playlistImport.importAPlaylist')} isOpen={isOpen} onClose={onClose}>
      <DialogTitle
        title={say('screens.playlistImport.importAPlaylist')}
        detail={say('screens.playlistImport.importAPlaylistDetail')}
      />

      <DialogContent className="flex flex-col gap-5 sm:flex-row sm:gap-6">
        <ul
          aria-label={say('screens.playlistImport.from')}
          className="flex shrink-0 flex-col gap-0.5 sm:w-52 sm:border-e sm:border-[var(--surface-line)] sm:pe-4"
        >
          {SOURCES.map((one) => (
            <li key={one}>
              <Button
                variant="row"
                size="none"
                isActive={source === one}
                hasTooltip={false}
                className="flex w-full flex-col items-start gap-0.5 px-3 py-2 text-start"
                onClick={() => {
                  setSource(one);
                  setFile(null);
                }}
              >
                <span className="text-sm font-medium text-text">{ABOUT[one].name}</span>
                <span className="text-xs text-text-muted">{ABOUT[one].takes}</span>
              </Button>
            </li>
          ))}
        </ul>

        <div className="flex min-w-0 flex-1 flex-col gap-5">
          <div className="flex flex-col gap-1">
            <h3 className="text-base font-semibold text-text">{shown.name}</h3>
            <p className="text-sm text-text-muted">{shown.about}</p>
          </div>

          {isFile ? (
            <FilePicker
              label={say('screens.playlistImport.chooseAFile')}
              accept={
                source === 'csv'
                  ? '.csv,text/csv'
                  : '.m3u,.m3u8,.pls,.xspf,audio/x-mpegurl,audio/x-scpls,application/xspf+xml'
              }
              variant="secondary"
              className="self-start"
              onPick={(picked) => {
                if (picked.size > MOST_FILE_BYTES) {
                  notify.say(say('screens.playlistImport.thatFileIsTooBig'));

                  return;
                }

                void picked.text().then((text) => {
                  setFile({ name: picked.name, text });
                });
              }}
            >
              <Icon of={FileIcon} size={16} />
              {file === null ? say('screens.playlistImport.chooseAFile') : file.name}
            </FilePicker>
          ) : source === 'spotify' || source === 'youtube' ? (
            <TextField
              label={say('screens.playlistImport.playlistLink')}
              type="url"
              placeholder="https://"
              value={link}
              onValueChange={setLink}
            />
          ) : (
            <div className="flex items-end gap-2">
              <TextField
                label={
                  source === 'listenbrainz'
                    ? say('screens.playlistImport.listenBrainzName')
                    : say('screens.playlistImport.lastFmName')
                }
                value={user}
                onValueChange={setUser}
                className="flex-1"
              />
              {source === 'listenbrainz' ? (
                <Button
                  variant="secondary"
                  disabled={user.trim() === ''}
                  onClick={() => {
                    setChosen(null);
                    setLookedUp(user.trim());
                  }}
                >
                  {say('screens.playlistImport.findPlaylists')}
                </Button>
              ) : null}
            </div>
          )}

          {source === 'listenbrainz' && lookedUp !== '' ? (
            theirs.isPending ? (
              <Spinner label={say('screens.playlistImport.findingPlaylists')} />
            ) : (theirs.data ?? []).length === 0 ? (
              <p className="text-sm text-text-muted">
                {say('screens.playlistImport.noPublicPlaylists')}
              </p>
            ) : (
              <ul className="flex max-h-56 flex-col overflow-y-auto">
                {(theirs.data ?? []).map((one) => (
                  <li key={one.id}>
                    <Button
                      variant="row"
                      size="none"
                      isActive={chosen === one.id}
                      hasTooltip={false}
                      className="flex w-full items-center justify-between gap-3 px-3 py-2 text-start"
                      onClick={() => {
                        setChosen(one.id);
                      }}
                    >
                      <span className="flex min-w-0 flex-col">
                        <span className="truncate text-sm font-medium text-text">{one.title}</span>
                        {one.isMadeForYou ? (
                          <span className="text-xs text-text-muted">
                            {say('screens.playlistImport.madeByListenBrainz')}
                          </span>
                        ) : null}
                      </span>
                      {chosen === one.id ? <Icon of={CheckIcon} size={16} /> : null}
                    </Button>
                  </li>
                ))}
              </ul>
            )
          ) : null}

          {source === 'lastfm' ? (
            <SegmentedRow
              label={say('screens.playlistImport.whichTracks')}
              fills
              value={list}
              items={[
                { id: 'loved', label: say('screens.playlistImport.lovedTracks') },
                { id: 'top', label: say('screens.playlistImport.mostPlayed') },
              ]}
              onSelect={(id) => {
                setList(id === 'top' ? 'top' : 'loved');
              }}
            />
          ) : null}

          <TextField
            label={say('screens.playlistImport.playlistName')}
            description={say('screens.playlistImport.playlistNameDetail')}
            value={name}
            onValueChange={setName}
          />

          {isFile ? null : (
            <Switch
              label={say('screens.playlistImport.keepInSync')}
              isOn={keepsSynced}
              onToggle={() => {
                setKeepsSynced(!keepsSynced);
              }}
            />
          )}
        </div>
      </DialogContent>

      <DialogFooter
        dismiss={{ onChoose: onClose }}
        confirm={{
          label: say('screens.playlistImport.import'),
          isDisabled: asked === null,
          isLoading: isSaving,
          onChoose: () => {
            if (asked === null) {
              return;
            }

            setIsSaving(true);
            void importPlaylist({
              source: asked,
              keepsSynced,
              ...(name.trim() === '' ? {} : { name: name.trim() }),
            }).then((answer) => {
              setIsSaving(false);

              if (answer.kind === 'refused') {
                notify.say(
                  answer.refusal?.message ?? say('error.music.thatPlaylistCouldNotBeRead'),
                );

                return;
              }

              const { playlistId, songs, matched } = answer.value;

              notify.say(
                say('screens.playlistImport.imported', {
                  songs,
                  matched,
                  missing: songs - matched,
                }),
              );
              void cache.invalidateQueries({ queryKey: musicQueries.playlists().queryKey });
              finish();
              onImported(playlistId);
            });
          },
        }}
      />
    </Dialog>
  );
};

ImportPlaylistDialog.displayName = 'ImportPlaylistDialog';

export { ImportPlaylistDialog };
