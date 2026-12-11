import { useState } from 'react';
import { Badge } from '@ValenceUI/Badge';
import { Button } from '@ValenceUI/Button';
import { SettingRow } from '@ValenceUI/SettingRow';
import { Switch } from '@ValenceUI/Switch';
import { TextField } from '@ValenceUI/TextField';
import { saveMusicBrainzServer } from '@ValenceClient/admin/saveMusicBrainzServer';
import { tellOutcome } from '@ValenceScreens/admin/tellOutcome';
import { PanelCardInfo } from '@ValenceScreens/components/PanelCardInfo/PanelCardInfo';
import { say } from '@ValenceI18n/say';
import type {
  MusicBrainzServer,
  MusicBrainzServerChange,
} from '@ValenceContracts/schemas/MusicBrainzServer';
import type { MusicBrainzServerRowsProps } from './MusicBrainzServerRows.types';

/**
 * Which MusicBrainz server music is looked up on: musicbrainz.org, or a copy of the admin's own,
 * set from a field that opens beside it and checked by the server before it is kept. With a copy of
 * their own, a switch below says whether musicbrainz.org is asked while it can't be reached. What
 * was just saved stands until the settings read again arrive, so a change made in between never
 * sends what was there before, and nothing can be opened or closed while a change is being saved.
 *
 * @param server - The server as saved.
 * @param onSaved - Told once a change is saved.
 */
const MusicBrainzServerRows = ({ server, onSaved }: MusicBrainzServerRowsProps) => {
  const [isEditing, setIsEditing] = useState(false);
  const [address, setAddress] = useState(server.address);
  const [isSaving, setIsSaving] = useState(false);
  const [kept, setKept] = useState<MusicBrainzServer | null>(null);
  const [given, setGiven] = useState(server);

  if (given !== server) {
    setGiven(server);
    setKept(null);
  }

  const current = kept ?? server;
  const title = say('screens.adminArea.musicBrainzServerRows.musicBrainzServer');
  const fallbackTitle = say('screens.adminArea.musicBrainzServerRows.useMusicBrainzOrgWhenDown');
  const isOwn = current.address !== '';

  const save = (change: MusicBrainzServerChange, onKept: () => void = () => undefined) => {
    setIsSaving(true);

    void saveMusicBrainzServer(change).then((refusal) => {
      setIsSaving(false);

      if (
        tellOutcome(
          say('screens.adminArea.musicBrainzServerRows.musicBrainzServerSaved'),
          refusal?.message ?? null,
        )
      ) {
        setKept(change);
        onKept();
        onSaved();
      }
    });
  };

  const stopEditing = () => {
    setIsEditing(false);
  };

  return (
    <>
      <SettingRow
        title={title}
        info={
          <PanelCardInfo
            label={say('screens.adminArea.statStrip.aboutLabel', { label: title })}
            detail={say('screens.adminArea.musicBrainzServerRows.musicBrainzServerAbout')}
            align="start"
          />
        }
        description={
          isOwn
            ? say('screens.adminArea.musicBrainzServerRows.asksYourOwn', {
                address: current.address,
              })
            : say('screens.adminArea.musicBrainzServerRows.asksMusicBrainzOrg')
        }
      >
        {isEditing ? (
          <>
            <TextField
              label={say('screens.adminArea.musicBrainzServerRows.serverAddress')}
              isLabelHidden
              type="url"
              size="sm"
              autoComplete="off"
              value={address}
              onValueChange={setAddress}
              placeholder={say('screens.adminArea.musicBrainzServerRows.addressExample')}
              className="w-56 max-w-full"
            />
            <Button variant="ghost" size="sm" disabled={isSaving} onClick={stopEditing}>
              {say('common.cancel')}
            </Button>
            <Button
              variant="confirm"
              size="sm"
              isLoading={isSaving}
              onClick={() => {
                save({ address: address.trim(), fallsBack: current.fallsBack }, stopEditing);
              }}
            >
              {say('common.save')}
            </Button>
          </>
        ) : (
          <>
            {isOwn ? (
              <Button
                variant="ghost"
                size="sm"
                isLoading={isSaving}
                onClick={() => {
                  save({ address: '', fallsBack: current.fallsBack });
                }}
              >
                {say('screens.adminArea.musicBrainzServerRows.useMusicBrainzOrg')}
              </Button>
            ) : (
              <Badge tone="quiet">
                {say('screens.adminArea.musicBrainzServerRows.musicBrainzOrg')}
              </Badge>
            )}
            <Button
              variant="secondary"
              size="sm"
              className="w-26"
              disabled={isSaving}
              onClick={() => {
                setAddress(current.address);
                setIsEditing(true);
              }}
            >
              {isOwn
                ? say('common.change')
                : say('screens.adminArea.musicBrainzServerRows.useYourOwn')}
            </Button>
          </>
        )}
      </SettingRow>

      {isOwn ? (
        <SettingRow
          title={fallbackTitle}
          info={
            <PanelCardInfo
              label={say('screens.adminArea.statStrip.aboutLabel', { label: fallbackTitle })}
              detail={say('screens.adminArea.musicBrainzServerRows.useMusicBrainzOrgWhenDownAbout')}
              align="start"
            />
          }
          description={say(
            'screens.adminArea.musicBrainzServerRows.useMusicBrainzOrgWhenDownDetail',
          )}
        >
          <Switch
            label={fallbackTitle}
            isLabelHidden
            isOn={current.fallsBack}
            disabled={isSaving}
            onToggle={() => {
              save({ address: current.address, fallsBack: !current.fallsBack });
            }}
          />
        </SettingRow>
      ) : null}
    </>
  );
};

MusicBrainzServerRows.displayName = 'MusicBrainzServerRows';

export { MusicBrainzServerRows };
