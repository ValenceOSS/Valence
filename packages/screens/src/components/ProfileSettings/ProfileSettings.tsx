import { desktopSystemOf } from '@ValenceClient/platform/desktopSystemOf';
import { AppIconSchema } from '@ValenceClient/shell/AppIconSchema';
import { useState } from 'react';
import { Icon } from '@ValenceUI/Icon';
import { PenSparkles as EditIcon } from '@keyline-icons/react';
import { Button } from '@ValenceUI/Button';
import { SettingRow } from '@ValenceUI/SettingRow';
import { TextField } from '@ValenceUI/TextField';
import { SegmentedRow } from '@ValenceUI/SegmentedRow';
import { readTheme } from '@ValenceClient/shell/theme';
import { THEME_CHOICES } from '@ValenceScreens/theme/themeChoices';
import { readMotion } from '@ValenceClient/shell/motion';
import { MOTION_CHOICES } from '@ValenceScreens/motion/motionChoices';
import { platformInUse } from '@ValenceClient/platform/installPlatform';
import { readDeviceChoices } from '@ValenceScreens/profiles/readDeviceChoices';
import { Switch } from '@ValenceUI/Switch';
import { PROFILE_COLOURS } from '@ValenceContracts/schemas/ViewerProfile';
import { STILL_WATCHING_OFF } from '@ValenceContracts/schemas/StillWatching';
import { STILL_WATCHING_CHOICES } from '@ValenceClient/profiles/STILL_WATCHING_CHOICES';
import { ProfileFace } from '@ValenceScreens/components/ProfileFace/ProfileFace';
import { FaceEditor } from '@ValenceScreens/components/FaceEditor/FaceEditor';
import { ColourChoice } from '@ValenceScreens/components/ColourChoice/ColourChoice';
import { PluginThemeRow } from '@ValenceScreens/components/AccountArea/components/PluginThemeRow/PluginThemeRow';
import type { ProfileSettingsProps } from './ProfileSettings.types';
import { say } from '@ValenceI18n/say';
import { SelectField } from '@ValenceUI/SelectField';
import { isLanguage } from '@ValenceI18n/isLanguage';
import { languageChoices } from '@ValenceClient/language/languageChoices';
import { readLanguagesInUse } from '@ValenceClient/language/readLanguagesInUse';
import { languageName } from '@ValenceI18n/languageName';
import { SAME_AS_THE_DEVICE } from '@ValenceClient/language/SAME_AS_THE_DEVICE';
import { useServerHas } from '@ValenceClient/about/useServerHas';

const FORMAT_CHOICES = [
  { id: 'hls', label: say('screens.accountArea.profileSettings.hls') },
  { id: 'dash', label: say('screens.accountArea.profileSettings.dash') },
] as const;

const CONNECTION_CHOICES = [
  { id: '1', label: '1' },
  { id: '2', label: '2' },
  { id: '3', label: '3' },
  { id: '4', label: '4' },
] as const;

/**
 * Everything about how somebody appears: their name, their picture, the colour behind it, and how
 * patient Valence is about asking whether they are still there, and the language they speak wherever
 * they watch, each named in itself. Beside them, what this device chooses for itself: its theme, movement and colours, whether a browser with WebGPU plays files it
 * cannot play by itself through its own player, on Windows which icon the taskbar shows it with, how many pieces of a film it fetches at once and in
 * which format, and in the desktop app whether this computer puts a notice up when something new
 * reaches the inbox. Those are kept on the device rather than the account, but wait for the same
 * button as the rest.
 *
 * Nothing here writes. Every control changes a draft the dialog holds, and one button in the foot
 * commits the lot — because these are facets of one profile rather than separate settings, and
 * answering them one write at a time means a stranger can see half a change while somebody is still
 * making up their mind about the rest.
 *
 * The rows are handed out loose rather than in a list of their own, so that whoever is drawing the
 * panel can run one hairline down the whole of it instead of stacking several boxed groups.
 *
 * @param profile - The profile as the server holds it, or nothing while it is being read.
 * @param draft - The profile as it would be saved, or nothing while there is nothing to change.
 * @param onDraft - Told what somebody changed.
 */
const ProfileSettings = ({ profile, draft, onDraft }: ProfileSettingsProps) => {
  const isOnTheDesktop = platformInUse().thisClientKind() === 'desktop';
  const isOnWindows =
    isOnTheDesktop &&
    typeof navigator !== 'undefined' &&
    desktopSystemOf(navigator.userAgent) === 'windows';
  const hasAGpu = typeof navigator !== 'undefined' && 'gpu' in navigator;
  const device = draft ?? readDeviceChoices();
  const serverLanguage = readLanguagesInUse().server;

  const [isEditing, setIsEditing] = useState(false);
  const isReady = profile !== null && draft !== null;
  const canSkipIntros = useServerHas('playback.skipsIntros') === true;

  return (
    <>
      <SettingRow
        title={say('screens.accountArea.profileSettings.displayName')}
        description={say('screens.accountArea.profileSettings.whatEverybodySharingThisServerSees')}
      >
        <TextField
          label={say('screens.accountArea.profileSettings.displayName')}
          isLabelHidden
          value={draft?.name ?? ''}
          onValueChange={(next) => {
            onDraft({ name: next });
          }}
          placeholder={profile?.name ?? say('common.yourName')}
          disabled={!isReady}
          size="sm"
          className="w-56"
        />
      </SettingRow>

      <SettingRow
        title={say('screens.faceEditor.yourFace')}
        description={
          draft?.photo === null || draft?.photo === undefined
            ? say('screens.accountArea.profileSettings.aPhotoOrGIFAnIllustratedAvatar')
            : say('screens.accountArea.profileSettings.yourNewFaceIsSavedWhen')
        }
      >
        {profile === null || draft === null ? null : (
          <ProfileFace
            shape="tile"
            profile={{ ...profile, name: draft.name, colour: draft.colour, avatar: draft.avatar }}
            pending={draft.avatar.kind === 'photo' ? draft.photo : null}
            className="size-10 shrink-0 text-sm"
          />
        )}

        <Button
          variant="secondary"
          size="sm"
          disabled={!isReady}
          onClick={() => {
            setIsEditing(true);
          }}
        >
          <Icon of={EditIcon} size={15} />
          {say('common.edit')}
        </Button>

        {profile === null || draft === null ? null : (
          <FaceEditor
            isOpen={isEditing}
            onClose={() => {
              setIsEditing(false);
            }}
            profile={profile}
            start={{ avatar: draft.avatar, photo: draft.photo, colour: draft.colour }}
            onUse={(choice) => {
              onDraft(choice);
              setIsEditing(false);
            }}
          />
        )}
      </SettingRow>

      <SettingRow
        title={say('common.language')}
        description={say('screens.accountArea.profileSettings.languageFollowsThisProfile')}
      >
        <SelectField
          label={say('common.language')}
          isLabelHidden
          size="sm"
          options={languageChoices(
            serverLanguage === null
              ? undefined
              : say('screens.accountArea.profileSettings.sameAsTheServer', {
                  language: languageName(serverLanguage),
                }),
          )}
          value={draft?.language ?? SAME_AS_THE_DEVICE}
          isDisabled={!isReady}
          onSelect={(chosen) => {
            onDraft({ language: isLanguage(chosen) ? chosen : null });
          }}
          className="w-56"
        />
      </SettingRow>

      <SettingRow
        title={say('common.theme')}
        description={say('screens.accountArea.profileSettings.keptOnThisDeviceRatherThan')}
      >
        <SegmentedRow
          size="sm"
          tone="accent"
          label={say('common.theme')}
          value={device.theme}
          items={THEME_CHOICES}
          onSelect={(chosen) => {
            onDraft({ theme: readTheme(chosen) });
          }}
        />
      </SettingRow>

      <PluginThemeRow
        choice={device.pluginTheme}
        onChoose={(pluginTheme) => {
          onDraft({ pluginTheme });
        }}
      />

      <SettingRow
        title={say('common.movement')}
        description={say('screens.accountArea.profileSettings.followingTheMachineUsesWhateverYour')}
      >
        <SegmentedRow
          size="sm"
          tone="accent"
          label={say('common.movement')}
          value={device.motion}
          items={MOTION_CHOICES}
          onSelect={(chosen) => {
            onDraft({ motion: readMotion(chosen) });
          }}
        />
      </SettingRow>

      {hasAGpu ? (
        <SettingRow
          title={say('screens.accountArea.profileSettings.playMoreFilmsInThisBrowser')}
          description={say('screens.accountArea.profileSettings.decodesWhatThisBrowserCannotPlay')}
        >
          <Switch
            label={say('screens.accountArea.profileSettings.playMoreFilmsInThisBrowser')}
            isLabelHidden
            isOn={device.playsInTheBrowser}
            disabled={!isReady}
            onToggle={() => {
              onDraft({ playsInTheBrowser: !device.playsInTheBrowser });
            }}
          />
        </SettingRow>
      ) : null}

      <SettingRow
        title={say('screens.accountArea.profileSettings.connectionsPerStream')}
        description={say('screens.accountArea.profileSettings.fetchesSeveralPiecesOfAFilm')}
      >
        <SegmentedRow
          size="sm"
          tone="accent"
          label={say('screens.accountArea.profileSettings.connectionsPerStream')}
          value={device.connections.toString()}
          items={CONNECTION_CHOICES}
          onSelect={(chosen) => {
            onDraft({ connections: Number(chosen) });
          }}
        />
      </SettingRow>

      <SettingRow
        title={say('screens.accountArea.profileSettings.streamingFormat')}
        description={say('screens.accountArea.profileSettings.dashIsReadFromTheSame')}
      >
        <SegmentedRow
          size="sm"
          tone="accent"
          label={say('screens.accountArea.profileSettings.streamingFormat')}
          value={device.streamingFormat}
          items={FORMAT_CHOICES}
          onSelect={(chosen) => {
            onDraft({ streamingFormat: chosen === 'dash' ? 'dash' : 'hls' });
          }}
        />
      </SettingRow>

      {isOnTheDesktop ? (
        <SettingRow
          title={say('screens.accountArea.profileSettings.desktopNotifications')}
          description={say('screens.accountArea.profileSettings.showsANoticeOnThisComputer')}
        >
          <Switch
            label={say('screens.accountArea.profileSettings.desktopNotifications')}
            isLabelHidden
            isOn={device.showsDesktopNotices}
            disabled={!isReady}
            onToggle={() => {
              onDraft({ showsDesktopNotices: !device.showsDesktopNotices });
            }}
          />
        </SettingRow>
      ) : null}

      {isOnWindows ? (
        <SettingRow
          title={say('screens.accountArea.profileSettings.appIcon')}
          description={say('screens.accountArea.profileSettings.theIconOnTheTaskbar')}
        >
          <SegmentedRow
            size="sm"
            tone="accent"
            label={say('screens.accountArea.profileSettings.appIcon')}
            value={device.appIcon}
            items={THEME_CHOICES}
            onSelect={(chosen) => {
              onDraft({ appIcon: AppIconSchema.parse(chosen) });
            }}
          />
        </SettingRow>
      ) : null}

      <SettingRow
        title={say('common.colour')}
        description={say('screens.accountArea.profileSettings.theBackgroundBehindYourInitialAnd')}
      >
        <ColourChoice
          label={say('common.colour')}
          value={draft?.colour ?? PROFILE_COLOURS[3]}
          presets={PROFILE_COLOURS.slice(0, 6)}
          onChange={(colour) => {
            onDraft({ colour });
          }}
        />
      </SettingRow>

      <SettingRow
        title={say('common.askIfYouAreStillWatching')}
        description={say('screens.accountArea.profileSettings.afterThisManyEpisodesPlayBy')}
      >
        <SegmentedRow
          size="sm"
          tone="accent"
          label={say('common.askIfYouAreStillWatching')}
          items={STILL_WATCHING_CHOICES}
          value={
            draft === null || draft.askStillWatchingAfter === STILL_WATCHING_OFF
              ? 'off'
              : draft.askStillWatchingAfter.toString()
          }
          onSelect={(chosen) => {
            onDraft({
              askStillWatchingAfter: chosen === 'off' ? STILL_WATCHING_OFF : Number(chosen),
            });
          }}
        />
      </SettingRow>

      <SettingRow
        title={say('screens.accountArea.profileSettings.preferTheBestCopy')}
        description={say('screens.accountArea.profileSettings.whereALinkedServerHasABetter')}
      >
        <Switch
          label={say('screens.accountArea.profileSettings.preferTheBestCopy')}
          isLabelHidden
          isOn={draft?.prefersBestCopy ?? false}
          disabled={!isReady}
          onToggle={() => {
            onDraft({ prefersBestCopy: !(draft?.prefersBestCopy ?? false) });
          }}
        />
      </SettingRow>

      {canSkipIntros ? (
        <SettingRow
          title={say('screens.accountArea.profileSettings.skipIntrosAutomatically')}
          description={say('screens.accountArea.profileSettings.jumpsPastAnEpisodesIntro')}
        >
          <Switch
            label={say('screens.accountArea.profileSettings.skipIntrosAutomatically')}
            isLabelHidden
            isOn={draft?.skipsIntros ?? false}
            disabled={!isReady}
            onToggle={() => {
              onDraft({ skipsIntros: !(draft?.skipsIntros ?? false) });
            }}
          />
        </SettingRow>
      ) : null}

      <SettingRow
        title={say('screens.accountArea.profileSettings.seasonalRows')}
        description={say('screens.accountArea.profileSettings.showsChristmasFilmsOnTheHomePage')}
      >
        <Switch
          label={say('screens.accountArea.profileSettings.seasonalRows')}
          isLabelHidden
          isOn={draft?.showsSeasonalRows ?? true}
          disabled={!isReady}
          onToggle={() => {
            onDraft({ showsSeasonalRows: !(draft?.showsSeasonalRows ?? true) });
          }}
        />
      </SettingRow>
    </>
  );
};

ProfileSettings.displayName = 'ProfileSettings';

export { ProfileSettings };
