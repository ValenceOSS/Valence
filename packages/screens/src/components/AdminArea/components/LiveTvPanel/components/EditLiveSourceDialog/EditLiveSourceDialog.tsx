import { useState } from 'react';
import { FileArrowUp as FileArrowUpIcon } from '@keyline-icons/react';
import { Dialog } from '@ValenceLabs/core/components/Dialog/Dialog';
import { DialogContent } from '@ValenceLabs/core/components/DialogContent/DialogContent';
import { DialogFooter } from '@ValenceLabs/core/components/DialogFooter/DialogFooter';
import { DialogHeader } from '@ValenceLabs/core/components/DialogHeader/DialogHeader';
import { DialogTitle } from '@ValenceLabs/core/components/DialogTitle/DialogTitle';
import { FileInput } from '@ValenceLabs/core/components/FileInput/FileInput';
import { Form } from '@ValenceLabs/core/components/Form/Form';

import { Toggle } from '@ValenceLabs/core/components/Toggle/Toggle';
import { ToggleGroup } from '@ValenceLabs/core/components/ToggleGroup/ToggleGroup';
import { Field } from '@ValenceLabs/core/components/Field/Field';
import { Input } from '@ValenceLabs/core/components/Input/Input';
import { changeLiveSource } from '@ValenceClient/live/changeLiveSource';
import { tellOutcome } from '@ValenceScreens/admin/tellOutcome';
import { failureOfRefusal } from '@ValenceScreens/admin/failureOf';
import { say } from '@ValenceI18n/say';
import type { StringKey } from '@ValenceI18n/StringKey';
import type {
  LiveSourceChange,
  LiveSourceKind,
  XtreamStreamFormat,
} from '@ValenceContracts/schemas/LiveTv';
import { XtreamUserAgentField } from '@ValenceScreens/components/AdminArea/components/LiveTvPanel/components/XtreamUserAgentField/XtreamUserAgentField';
import type { EditLiveSourceDialogProps } from './EditLiveSourceDialog.types';

const ADDRESS_LABELS = {
  stream: 'screens.adminArea.liveTvPanel.streamAddress',
  playlistUrl: 'screens.adminArea.liveTvPanel.playlistAddress',
  tuner: 'screens.adminArea.liveTvPanel.tunerAddress',
  embed: 'screens.adminArea.liveTvPanel.pageAddress',
  xtream: 'common.serverAddress',
} as const satisfies Record<Exclude<LiveSourceKind, 'playlistFile'>, StringKey>;

/**
 * Renames a live TV source and changes where it reads its channels from: the address of its
 * stream, playlist, tuner, page or Xtream server, or a new copy of an uploaded playlist, and an
 * Xtream account's username and password. The password is never shown: it is left empty, and only
 * a new one typed there is saved. An Xtream source also has, set apart as advanced, the user agent
 * it asks its provider as — Valence's own, VLC's, which most providers let in, a browser's, or one
 * typed in — and whether it asks for each channel as MPEG-TS or as HLS. Reads the
 * source again when where or how it reads from changes.
 *
 * @param source - The source, or nothing while the dialog is lowered.
 * @param onClose - Told to lower it.
 * @param onChanged - Told once the source is changed.
 */
const EditLiveSourceDialog = ({ source, onClose, onChanged }: EditLiveSourceDialogProps) => {
  const [editing, setEditing] = useState<string | null>(null);
  const [name, setName] = useState('');
  const [address, setAddress] = useState('');
  const [playlist, setPlaylist] = useState<{ name: string; text: string } | null>(null);
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [askingAs, setAskingAs] = useState<string | null>(null);
  const [streamFormat, setStreamFormat] = useState<XtreamStreamFormat>('ts');
  const [problem, setProblem] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  if (source !== null && editing !== source.id) {
    setEditing(source.id);
    setName(source.name);
    setAddress(source.address ?? '');
    setUsername(source.username ?? '');
    setPassword('');
    setAskingAs(source.userAgent);
    setStreamFormat(source.streamFormat ?? 'ts');
    setPlaylist(null);
    setProblem(null);
  }

  const save = () => {
    if (source === null) {
      return;
    }

    if (name.trim() === '') {
      setProblem(say('screens.adminArea.editLiveSourceDialog.giveItAName'));

      return;
    }

    if (source.kind !== 'playlistFile' && address.trim() === '') {
      setProblem(say('screens.adminArea.editLiveSourceDialog.giveItAnAddress'));

      return;
    }

    const change: LiveSourceChange = {
      ...(name.trim() === source.name ? {} : { name: name.trim() }),
      ...(source.kind === 'playlistFile' || address.trim() === (source.address ?? '')
        ? {}
        : { address: address.trim() }),
      ...(playlist === null ? {} : { playlist: playlist.text }),
      ...(source.kind !== 'xtream' ||
      username.trim() === '' ||
      username.trim() === (source.username ?? '')
        ? {}
        : { username: username.trim() }),
      ...(source.kind !== 'xtream' || password === '' ? {} : { password }),
      ...(source.kind !== 'xtream' || askingAs === source.userAgent ? {} : { userAgent: askingAs }),
      ...(source.kind !== 'xtream' || streamFormat === (source.streamFormat ?? 'ts')
        ? {}
        : { streamFormat }),
    };

    if (Object.keys(change).length === 0) {
      onClose();

      return;
    }

    const isReading =
      change.address !== undefined ||
      change.playlist !== undefined ||
      change.username !== undefined ||
      change.password !== undefined ||
      change.userAgent !== undefined ||
      change.streamFormat !== undefined;

    setIsSaving(true);
    setProblem(null);

    void changeLiveSource(source.id, change)
      .then((sent) => {
        if (sent.refusal !== null) {
          setProblem(failureOfRefusal(sent.refusal));

          return;
        }

        if (
          tellOutcome(
            isReading
              ? say('screens.adminArea.liveTvPanel.readNameCountChannels', {
                  name: sent.value?.name ?? name.trim(),
                  count: String(sent.value?.channelCount ?? 0),
                })
              : say('common.savedName', { name: sent.value?.name ?? name.trim() }),
            null,
          )
        ) {
          onChanged();
          onClose();
        }
      })
      .finally(() => {
        setIsSaving(false);
      });
  };

  return (
    <Dialog
      label={say('screens.adminArea.editLiveSourceDialog.editSource')}
      open={source !== null}
      onOpenChange={(open) => {
        if (!open) {
          onClose();
        }
      }}
    >
      <DialogHeader compact close closeLabel={say('common.close')}>
        <DialogTitle>{say('screens.adminArea.editLiveSourceDialog.editSource')}</DialogTitle>
      </DialogHeader>

      <Form
        aria-label={say('screens.adminArea.editLiveSourceDialog.editSource')}
        onSubmit={(event) => {
          event.preventDefault();
          save();
        }}
        className="flex min-h-0 max-w-none flex-1 flex-col"
      >
        <DialogContent>
          <div className="flex flex-col gap-4">
            <Field label={say('common.name')}>
              <Input value={name} onValueChange={setName} />
            </Field>

            {source === null ? null : source.kind === 'playlistFile' ? (
              <div className="flex flex-col gap-1.5">
                <span className="text-sm font-medium text-text">{say('common.playlist')}</span>
                <div className="flex items-center gap-3">
                  <FileInput
                    aria-label={say('screens.adminArea.editLiveSourceDialog.replaceThePlaylist')}
                    accept=".m3u,.m3u8,audio/x-mpegurl,application/vnd.apple.mpegurl"
                    variant="secondary"
                    size="sm"
                    icon={FileArrowUpIcon}
                    value={[]}
                    onFilesChange={(files) => {
                      const file = files[0];

                      if (file !== undefined) {
                        void file.text().then((text) => {
                          setPlaylist({ name: file.name, text });
                        });
                      }
                    }}
                  >
                    {playlist === null
                      ? say('screens.adminArea.editLiveSourceDialog.replaceThePlaylist')
                      : say('common.chooseAnother')}
                  </FileInput>
                  <span className="truncate text-xs text-muted">{playlist?.name ?? ''}</span>
                </div>
                <span className="text-xs text-muted">
                  {say(
                    'screens.adminArea.editLiveSourceDialog.itsChannelsAreReadAgainFromTheNewFile',
                  )}
                </span>
              </div>
            ) : (
              <Field
                label={say(ADDRESS_LABELS[source.kind])}
                description={say(
                  'screens.adminArea.editLiveSourceDialog.changingItReadsTheChannelsAgain',
                )}
              >
                <Input value={address} onValueChange={setAddress} />
              </Field>
            )}

            {source?.kind === 'xtream' ? (
              <>
                <Field label={say('common.username')}>
                  <Input value={username} onValueChange={setUsername} autoComplete="off" />
                </Field>
                <Field
                  label={say('common.password')}
                  description={say('screens.adminArea.liveTvPanel.leaveEmptyToKeepThePassword')}
                >
                  <Input
                    value={password}
                    onValueChange={setPassword}
                    type="password"
                    autoComplete="new-password"
                  />
                </Field>

                <h3 className="pt-2 text-sm font-semibold text-text">
                  {say('screens.adminArea.editLiveSourceDialog.advanced')}
                </h3>
                <XtreamUserAgentField
                  key={source.id}
                  initial={source.userAgent}
                  onChange={setAskingAs}
                />
                <div className="flex flex-col gap-1.5">
                  <span className="text-sm font-medium text-text">
                    {say('screens.adminArea.editLiveSourceDialog.streamFormat')}
                  </span>
                  <ToggleGroup
                    label={say('screens.adminArea.editLiveSourceDialog.streamFormat')}
                    size="sm"
                    className="self-start"
                    value={streamFormat}
                    onValueChange={(next) => {
                      if (next !== '') {
                        setStreamFormat(next === 'hls' ? 'hls' : 'ts');
                      }
                    }}
                  >
                    <Toggle value="ts">
                      {say('screens.adminArea.editLiveSourceDialog.mpegTs')}
                    </Toggle>
                    <Toggle value="hls">{say('screens.accountArea.profileSettings.hls')}</Toggle>
                  </ToggleGroup>
                  <span className="text-xs text-muted">
                    {say(
                      'screens.adminArea.editLiveSourceDialog.tryTheOtherIfChannelsWontStartOrKeepStopping',
                    )}
                  </span>
                </div>
              </>
            ) : null}

            {problem === null ? null : (
              <p role="alert" className="text-sm text-error">
                {problem}
              </p>
            )}
          </div>
        </DialogContent>

        <DialogFooter
          dismiss={{ label: say('common.cancel'), onChoose: onClose }}
          confirm={{ label: say('common.save'), submit: true, loading: isSaving }}
        />
      </Form>
    </Dialog>
  );
};

EditLiveSourceDialog.displayName = 'EditLiveSourceDialog';

export { EditLiveSourceDialog };
