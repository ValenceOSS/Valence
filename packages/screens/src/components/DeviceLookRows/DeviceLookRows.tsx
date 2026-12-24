import { ListGroup } from '@ValenceLabs/core/components/ListGroup/ListGroup';
import { desktopSystemOf } from '@ValenceClient/platform/desktopSystemOf';
import { platformInUse } from '@ValenceClient/platform/installPlatform';
import { AppIconSchema } from '@ValenceClient/shell/AppIconSchema';
import { readMotion } from '@ValenceClient/shell/motion';
import { readTheme } from '@ValenceClient/shell/theme';
import { Radio } from '@ValenceLabs/core/components/Radio/Radio';
import { RadioGroup } from '@ValenceLabs/core/components/RadioGroup/RadioGroup';
import { Toggle } from '@ValenceLabs/core/components/Toggle/Toggle';
import { ToggleGroup } from '@ValenceLabs/core/components/ToggleGroup/ToggleGroup';
import { chooseFor } from '@ValenceClient/shell/choices/chooseFor';
import { useStoredChoice } from '@ValenceClient/shell/choices/useStoredChoice';
import { ACCENT } from '@ValenceClient/shell/choices/ACCENT';
import { TEXT_SIZE } from '@ValenceClient/shell/choices/TEXT_SIZE';
import { TRANSPARENCY } from '@ValenceClient/shell/choices/TRANSPARENCY';
import { ThemePreview } from '@ValenceScreens/components/ThemePreview/ThemePreview';
import { SettingInfo } from '@ValenceScreens/components/SettingInfo/SettingInfo';
import { ListRow } from '@ValenceLabs/core/components/ListRow/ListRow';
import { MOTION_CHOICES } from '@ValenceScreens/motion/motionChoices';
import { THEME_CHOICES } from '@ValenceScreens/theme/themeChoices';
import { useDeviceChoices } from '@ValenceScreens/profiles/useDeviceChoices';
import { PluginThemeRow } from '@ValenceScreens/components/DeviceLookRows/components/PluginThemeRow/PluginThemeRow';
import { say } from '@ValenceI18n/say';

const ACCENT_CHOICES = [
  { id: 'default', label: say('common.default') },
  { id: 'profile', label: say('screens.accountArea.profileColour') },
] as const;

const TEXT_SIZE_CHOICES = [
  { id: 'small', label: say('common.small') },
  { id: 'default', label: say('common.default') },
  { id: 'large', label: say('common.large') },
] as const;

/**
 * How Valence looks and moves on this device: its theme, chosen by a picture of each, a plugin's
 * colours, whether the accent is Valence's or the profile's own colour, how big its text is, how
 * much it moves, how much it sees through, and on Windows which icon the taskbar shows. Each takes
 * hold the moment it is chosen.
 */
const DeviceLookRows = () => {
  const { choices, change } = useDeviceChoices();
  const accent = useStoredChoice(ACCENT);
  const textSize = useStoredChoice(TEXT_SIZE);
  const transparency = useStoredChoice(TRANSPARENCY);
  const isOnWindows =
    platformInUse().thisClientKind() === 'desktop' &&
    typeof navigator !== 'undefined' &&
    desktopSystemOf(navigator.userAgent) === 'windows';

  return (
    <>
      <ListGroup title={say('common.theme')}>
        <RadioGroup
          look="tiles"
          label={say('common.theme')}
          hideLabel
          value={choices.theme}
          onValueChange={(chosen) => {
            change({ theme: readTheme(chosen) });
          }}
        >
          {THEME_CHOICES.map((choice) => (
            <Radio
              key={choice.id}
              value={choice.id}
              label={choice.label}
              picture={<ThemePreview theme={choice.id} />}
            />
          ))}
        </RadioGroup>
      </ListGroup>

      <PluginThemeRow
        choice={choices.pluginTheme}
        onChoose={(pluginTheme) => {
          change({ pluginTheme });
        }}
      />

      <ListRow
        title={say('common.accentColour')}
        description={say('screens.accountArea.short.accentColour')}
        info={
          <SettingInfo
            name={say('common.accentColour')}
            detail={say('screens.accountArea.yourProfileColourIsSetOnProfile')}
          />
        }
      >
        <ToggleGroup
          size="sm"
          fill
          className="w-64 max-w-full"
          label={say('common.accentColour')}
          value={accent}
          onValueChange={(chosen) => {
            chooseFor(ACCENT, chosen);
          }}
        >
          {ACCENT_CHOICES.map((one) => (
            <Toggle key={one.id} value={one.id}>
              {one.label}
            </Toggle>
          ))}
        </ToggleGroup>
      </ListRow>

      <ListRow
        title={say('common.textSize')}
        description={say('screens.accountArea.short.textSize')}
      >
        <ToggleGroup
          size="sm"
          fill
          className="w-64 max-w-full"
          label={say('common.textSize')}
          value={textSize}
          onValueChange={(chosen) => {
            chooseFor(TEXT_SIZE, chosen);
          }}
        >
          {TEXT_SIZE_CHOICES.map((one) => (
            <Toggle key={one.id} value={one.id}>
              {one.label}
            </Toggle>
          ))}
        </ToggleGroup>
      </ListRow>

      <ListRow
        title={say('common.movement')}
        description={say('screens.accountArea.short.movement')}
        info={
          <SettingInfo
            name={say('common.movement')}
            detail={say('screens.accountArea.profileSettings.followingTheMachineUsesWhateverYour')}
          />
        }
      >
        <ToggleGroup
          size="sm"
          fill
          className="w-64 max-w-full"
          label={say('common.movement')}
          value={choices.motion}
          onValueChange={(chosen) => {
            change({ motion: readMotion(chosen) });
          }}
        >
          {MOTION_CHOICES.map((one) => (
            <Toggle key={one.id} value={one.id}>
              {one.label}
            </Toggle>
          ))}
        </ToggleGroup>
      </ListRow>

      <ListRow
        title={say('screens.accountArea.transparency')}
        description={say('screens.accountArea.short.transparency')}
        info={
          <SettingInfo
            name={say('screens.accountArea.transparency')}
            detail={say('screens.accountArea.reducedMakesSeeThroughPanelsSolid')}
          />
        }
      >
        <ToggleGroup
          size="sm"
          fill
          className="w-64 max-w-full"
          label={say('screens.accountArea.transparency')}
          value={transparency}
          onValueChange={(chosen) => {
            chooseFor(TRANSPARENCY, chosen);
          }}
        >
          {MOTION_CHOICES.map((one) => (
            <Toggle key={one.id} value={one.id}>
              {one.label}
            </Toggle>
          ))}
        </ToggleGroup>
      </ListRow>

      {isOnWindows ? (
        <ListRow
          title={say('screens.accountArea.profileSettings.appIcon')}
          description={say('screens.accountArea.profileSettings.theIconOnTheTaskbar')}
        >
          <ToggleGroup
            size="sm"
            fill
            className="w-64 max-w-full"
            label={say('screens.accountArea.profileSettings.appIcon')}
            value={choices.appIcon}
            onValueChange={(chosen) => {
              change({ appIcon: AppIconSchema.parse(chosen) });
            }}
          >
            {THEME_CHOICES.map((one) => (
              <Toggle key={one.id} value={one.id}>
                {one.label}
              </Toggle>
            ))}
          </ToggleGroup>
        </ListRow>
      ) : null}
    </>
  );
};

DeviceLookRows.displayName = 'DeviceLookRows';

export { DeviceLookRows };
