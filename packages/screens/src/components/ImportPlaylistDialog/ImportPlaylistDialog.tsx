import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Check as CheckIcon, FileText as FileIcon } from '@keyline-icons/react';
import { Button } from '@ValenceLabs/core/components/Button/Button';
import { Dialog } from '@ValenceLabs/core/components/Dialog/Dialog';
import { DialogContent } from '@ValenceLabs/core/components/DialogContent/DialogContent';
import { DialogFooter } from '@ValenceLabs/core/components/DialogFooter/DialogFooter';
import { DialogSubtitle } from '@ValenceLabs/core/components/DialogSubtitle/DialogSubtitle';
import { DialogHeader } from '@ValenceLabs/core/components/DialogHeader/DialogHeader';
import { DialogTitle } from '@ValenceLabs/core/components/DialogTitle/DialogTitle';
import { FileInput } from '@ValenceLabs/core/components/FileInput/FileInput';
import { Icon } from '@ValenceLabs/core/components/Icon/Icon';
import { Toggle } from '@ValenceLabs/core/components/Toggle/Toggle';
import { ToggleGroup } from '@ValenceLabs/core/components/ToggleGroup/ToggleGroup';
import { Spinner } from '@ValenceLabs/core/components/Spinner/Spinner';
import { Switch } from '@ValenceLabs/core/components/Switch/Switch';
import { Field } from '@ValenceLabs/core/components/Field/Field';
import { Input } from '@ValenceLabs/core/components/Input/Input';
import { failed } from '@ValenceLabs/core/components/Toast/failed';
import { worked } from '@ValenceLabs/core/components/Toast/worked';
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
    name: say('screens.adminArea.liveTvPanel.playlistFile'),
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
    name: say('common.lastFm'),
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
    <Dialog
      label={say('screens.playlistImport.importAPlaylist')}
      open={isOpen}
      onOpenChange={(open) => {
        if (!open) {
          onClose();
        }
      }}
      focusFirst
    >
      <DialogHeader>
        <DialogTitle>{say('screens.playlistImport.importAPlaylist')}</DialogTitle>
        <DialogSubtitle>{say('screens.playlistImport.importAPlaylistDetail')}</DialogSubtitle>
      </DialogHeader>

      <DialogContent>
        <div className="flex flex-col gap-5 sm:flex-row sm:gap-6">
          <ul
            aria-label={say('screens.playlistImport.from')}
            className="flex shrink-0 flex-col gap-0.5 sm:w-52 sm:border-e sm:border-line sm:pe-4"
          >
            {SOURCES.map((one) => (
              <li key={one}>
                <Button
                  variant="ghost"
                  morph={false}
                  tooltip={false}
                  pressed={source === one}
                  className="h-auto w-full justify-start px-3 py-2 text-start [&>.v-btn-text]:flex [&>.v-btn-text]:flex-col [&>.v-btn-text]:items-start [&>.v-btn-text]:gap-0.5"
                  onClick={() => {
                    setSource(one);
                    setFile(null);
                  }}
                >
                  <span className="text-sm font-medium text-text">{ABOUT[one].name}</span>
                  <span className="text-xs text-muted">{ABOUT[one].takes}</span>
                </Button>
              </li>
            ))}
          </ul>

          <div className="flex min-w-0 flex-1 flex-col gap-5">
            <div className="flex flex-col gap-1">
              <h3 className="text-base font-semibold text-text">{shown.name}</h3>
              <p className="text-sm text-muted">{shown.about}</p>
            </div>

            {isFile ? (
              <FileInput
                look="button"
                aria-label={say('screens.playlistImport.chooseAFile')}
                icon={FileIcon}
                value={[]}
                accept={
                  source === 'csv'
                    ? '.csv,text/csv'
                    : '.m3u,.m3u8,.pls,.xspf,audio/x-mpegurl,audio/x-scpls,application/xspf+xml'
                }
                variant="secondary"
                className="self-start"
                onFilesChange={(files) => {
                  const picked = files[0];

                  if (picked === undefined) {
                    return;
                  }

                  if (picked.size > MOST_FILE_BYTES) {
                    failed(say('screens.playlistImport.thatFileIsTooBig'));

                    return;
                  }

                  void picked.text().then((text) => {
                    setFile({ name: picked.name, text });
                  });
                }}
              >
                {file === null ? say('screens.playlistImport.chooseAFile') : file.name}
              </FileInput>
            ) : source === 'spotify' || source === 'youtube' ? (
              <Field label={say('screens.playlistImport.playlistLink')}>
                <Input type="url" placeholder="https://" value={link} onValueChange={setLink} />
              </Field>
            ) : (
              <div className="flex items-end gap-2">
                <Field
                  label={
                    source === 'listenbrainz'
                      ? say('screens.playlistImport.listenBrainzName')
                      : say('screens.playlistImport.lastFmName')
                  }
                  className="flex-1"
                >
                  <Input value={user} onValueChange={setUser} />
                </Field>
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
                <p className="text-sm text-muted">
                  {say('screens.playlistImport.noPublicPlaylists')}
                </p>
              ) : (
                <ul className="flex max-h-56 flex-col overflow-y-auto">
                  {(theirs.data ?? []).map((one) => (
                    <li key={one.id}>
                      <Button
                        variant="ghost"
                        morph={false}
                        tooltip={false}
                        pressed={chosen === one.id}
                        className="h-auto w-full px-3 py-2 text-start [&>.v-btn-text]:flex [&>.v-btn-text]:w-full [&>.v-btn-text]:items-center [&>.v-btn-text]:justify-between [&>.v-btn-text]:gap-3"
                        onClick={() => {
                          setChosen(one.id);
                        }}
                      >
                        <span className="flex min-w-0 flex-col">
                          <span className="truncate text-sm font-medium text-text">
                            {one.title}
                          </span>
                          {one.isMadeForYou ? (
                            <span className="text-xs text-muted">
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
              <ToggleGroup
                label={say('screens.playlistImport.whichTracks')}
                fill
                value={list}
                onValueChange={(id) => {
                  setList(id === 'top' ? 'top' : 'loved');
                }}
              >
                <Toggle value="loved">{say('screens.playlistImport.lovedTracks')}</Toggle>
                <Toggle value="top">{say('common.mostPlayed')}</Toggle>
              </ToggleGroup>
            ) : null}

            <Field
              label={say('common.name')}
              description={say('screens.playlistImport.playlistNameDetail')}
            >
              <Input value={name} onValueChange={setName} />
            </Field>

            {isFile ? null : (
              <Switch
                label={say('screens.playlistImport.keepInSync')}
                checked={keepsSynced}
                onCheckedChange={() => {
                  setKeepsSynced(!keepsSynced);
                }}
              />
            )}
          </div>
        </div>
      </DialogContent>

      <DialogFooter
        dismiss={{ label: say('common.cancel'), onChoose: onClose }}
        confirm={{
          label: say('screens.adminArea.adminSections.import'),
          disabled: asked === null,
          loading: isSaving,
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
                failed(answer.refusal?.message ?? say('error.music.thatPlaylistCouldNotBeRead'));

                return;
              }

              const { playlistId, songs, matched } = answer.value;

              worked(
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
