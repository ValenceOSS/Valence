import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { X as XIcon } from '@keyline-icons/react/fill';
import { FileArrowUp as FileArrowUpIcon } from '@keyline-icons/react';
import { Button } from '@ValenceUI/Button';
import { Dialog } from '@ValenceUI/Dialog';
import { DialogContent } from '@ValenceUI/DialogContent';
import { DialogFooter } from '@ValenceUI/DialogFooter';
import { DialogTitle } from '@ValenceUI/DialogTitle';
import { FilePicker } from '@ValenceUI/FilePicker';
import { Form } from '@ValenceUI/Form';
import { Icon } from '@ValenceUI/Icon';
import { SegmentedRow } from '@ValenceUI/SegmentedRow';
import { SelectField } from '@ValenceUI/SelectField';
import { TextField } from '@ValenceUI/TextField';
import { changeLiveSource } from '@ValenceClient/live/changeLiveSource';
import { aboutQueries } from '@ValenceClient/query/aboutQueries';
import { valenceUserAgent } from '@ValenceCore/network/valenceUserAgent';
import { tellOutcome } from '@ValenceScreens/admin/tellOutcome';
import { failureOfRefusal } from '@ValenceScreens/admin/failureOf';
import { say } from '@ValenceI18n/say';
import type { StringKey } from '@ValenceI18n/StringKey';
import type {
  LiveSourceChange,
  LiveSourceKind,
  XtreamStreamFormat,
} from '@ValenceContracts/schemas/LiveTv';
import { XTREAM_USER_AGENTS } from './XTREAM_USER_AGENTS';
import type { EditLiveSourceDialogProps } from './EditLiveSourceDialog.types';

type UserAgentChoice = 'valence' | 'vlc' | 'chrome' | 'custom';

/**
 * Which of the offered user agents a source's is, or that it is one of its own.
 *
 * @param userAgent - The user agent the source asks as, or nothing for Valence's own.
 * @returns The choice it is.
 */
const userAgentChoiceOf = (userAgent: string | null): UserAgentChoice =>
  userAgent === null
    ? 'valence'
    : userAgent === XTREAM_USER_AGENTS.vlc
      ? 'vlc'
      : userAgent === XTREAM_USER_AGENTS.chrome
        ? 'chrome'
        : 'custom';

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
  const about = useQuery(aboutQueries.server());
  const ourVersion = about.data?.version ?? null;
  const [editing, setEditing] = useState<string | null>(null);
  const [name, setName] = useState('');
  const [address, setAddress] = useState('');
  const [playlist, setPlaylist] = useState<{ name: string; text: string } | null>(null);
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [userAgentChoice, setUserAgentChoice] = useState<UserAgentChoice>('valence');
  const [userAgent, setUserAgent] = useState('');
  const [streamFormat, setStreamFormat] = useState<XtreamStreamFormat>('ts');
  const [problem, setProblem] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  if (source !== null && editing !== source.id) {
    setEditing(source.id);
    setName(source.name);
    setAddress(source.address ?? '');
    setUsername(source.username ?? '');
    setPassword('');
    setUserAgentChoice(userAgentChoiceOf(source.userAgent));
    setUserAgent(userAgentChoiceOf(source.userAgent) === 'custom' ? (source.userAgent ?? '') : '');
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

    const askingAs =
      userAgentChoice === 'valence'
        ? null
        : userAgentChoice === 'custom'
          ? userAgent.trim() === ''
            ? null
            : userAgent.trim()
          : XTREAM_USER_AGENTS[userAgentChoice];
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
      isOpen={source !== null}
      onClose={onClose}
    >
      <DialogTitle title={say('screens.adminArea.editLiveSourceDialog.editSource')}>
        <Button isIconOnly variant="ghost" label={say('common.close')} size="sm" onClick={onClose}>
          <Icon of={XIcon} size={16} />
        </Button>
      </DialogTitle>

      <Form
        label={say('screens.adminArea.editLiveSourceDialog.editSource')}
        onSubmit={(event) => {
          event.preventDefault();
          save();
        }}
        isDialog
      >
        <DialogContent>
          <div className="flex flex-col gap-4">
            <TextField label={say('common.name')} value={name} onValueChange={setName} />

            {source === null ? null : source.kind === 'playlistFile' ? (
              <div className="flex flex-col gap-1.5">
                <span className="text-sm font-medium text-text">{say('common.playlist')}</span>
                <div className="flex items-center gap-3">
                  <FilePicker
                    label={say('screens.adminArea.editLiveSourceDialog.replaceThePlaylist')}
                    accept=".m3u,.m3u8,audio/x-mpegurl,application/vnd.apple.mpegurl"
                    size="sm"
                    onPick={(file) => {
                      void file.text().then((text) => {
                        setPlaylist({ name: file.name, text });
                      });
                    }}
                  >
                    <Icon of={FileArrowUpIcon} size={15} />
                    {playlist === null
                      ? say('screens.adminArea.editLiveSourceDialog.replaceThePlaylist')
                      : say('common.chooseAnother')}
                  </FilePicker>
                  <span className="truncate text-xs text-text-muted">{playlist?.name ?? ''}</span>
                </div>
                <span className="text-xs text-text-muted">
                  {say(
                    'screens.adminArea.editLiveSourceDialog.itsChannelsAreReadAgainFromTheNewFile',
                  )}
                </span>
              </div>
            ) : (
              <TextField
                label={say(ADDRESS_LABELS[source.kind])}
                value={address}
                onValueChange={setAddress}
                description={say(
                  'screens.adminArea.editLiveSourceDialog.changingItReadsTheChannelsAgain',
                )}
              />
            )}

            {source?.kind === 'xtream' ? (
              <>
                <TextField
                  label={say('common.username')}
                  value={username}
                  onValueChange={setUsername}
                  autoComplete="off"
                />
                <TextField
                  label={say('common.password')}
                  value={password}
                  onValueChange={setPassword}
                  type="password"
                  autoComplete="new-password"
                  description={say('screens.adminArea.liveTvPanel.leaveEmptyToKeepThePassword')}
                />

                <h3 className="pt-2 text-sm font-semibold text-text">
                  {say('screens.adminArea.editLiveSourceDialog.advanced')}
                </h3>
                <SelectField
                  label={say('screens.adminArea.editLiveSourceDialog.userAgent')}
                  description={say(
                    'screens.adminArea.editLiveSourceDialog.leaveItAsValenceUnlessYourProviderOnlyLetsCertainAppsIn',
                  )}
                  options={[
                    {
                      id: 'valence',
                      label: say('common.valence'),
                      ...(ourVersion === null ? {} : { detail: valenceUserAgent(ourVersion) }),
                    },
                    {
                      id: 'vlc',
                      label: say('screens.adminArea.editLiveSourceDialog.vlc'),
                      detail: XTREAM_USER_AGENTS.vlc,
                    },
                    {
                      id: 'chrome',
                      label: say('common.chrome'),
                      detail: (
                        <span className="block max-w-60 truncate" title={XTREAM_USER_AGENTS.chrome}>
                          {XTREAM_USER_AGENTS.chrome}
                        </span>
                      ),
                    },
                    { id: 'custom', label: say('screens.adminArea.addLibraryDialog.custom') },
                  ]}
                  value={userAgentChoice}
                  showsDetail
                  onSelect={(next) => {
                    setUserAgentChoice(
                      next === 'vlc' || next === 'chrome' || next === 'custom' ? next : 'valence',
                    );
                  }}
                />
                {userAgentChoice === 'custom' ? (
                  <TextField
                    label={say('screens.adminArea.editLiveSourceDialog.userAgentToSend')}
                    value={userAgent}
                    onValueChange={setUserAgent}
                    autoComplete="off"
                  />
                ) : null}
                <div className="flex flex-col gap-1.5">
                  <span className="text-sm font-medium text-text">
                    {say('screens.adminArea.editLiveSourceDialog.streamFormat')}
                  </span>
                  <SegmentedRow
                    label={say('screens.adminArea.editLiveSourceDialog.streamFormat')}
                    size="sm"
                    className="self-start"
                    items={[
                      { id: 'ts', label: say('screens.adminArea.editLiveSourceDialog.mpegTs') },
                      { id: 'hls', label: say('screens.accountArea.profileSettings.hls') },
                    ]}
                    value={streamFormat}
                    onSelect={(next) => {
                      setStreamFormat(next === 'hls' ? 'hls' : 'ts');
                    }}
                  />
                  <span className="text-xs text-text-muted">
                    {say(
                      'screens.adminArea.editLiveSourceDialog.tryTheOtherIfChannelsWontStartOrKeepStopping',
                    )}
                  </span>
                </div>
              </>
            ) : null}

            {problem === null ? null : (
              <p role="alert" className="text-sm text-danger">
                {problem}
              </p>
            )}
          </div>
        </DialogContent>

        <DialogFooter
          dismiss={{ onChoose: onClose }}
          confirm={{ label: say('common.save'), isSubmit: true, isLoading: isSaving }}
        />
      </Form>
    </Dialog>
  );
};

EditLiveSourceDialog.displayName = 'EditLiveSourceDialog';

export { EditLiveSourceDialog };
