import { desktopSystemOf } from '@ValenceClient/platform/desktopSystemOf';
import { platformInUse } from '@ValenceClient/platform/installPlatform';
import { AppIconSchema } from '@ValenceClient/shell/AppIconSchema';
import { readMotion } from '@ValenceClient/shell/motion';
import { readTheme } from '@ValenceClient/shell/theme';
import { ChoiceList } from '@ValenceUI/ChoiceList';
import { SegmentedRow } from '@ValenceUI/SegmentedRow';
import { chooseFor } from '@ValenceClient/shell/choices/chooseFor';
import { useStoredChoice } from '@ValenceClient/shell/choices/useStoredChoice';
import { ACCENT } from '@ValenceClient/shell/choices/ACCENT';
import { TEXT_SIZE } from '@ValenceClient/shell/choices/TEXT_SIZE';
import { TRANSPARENCY } from '@ValenceClient/shell/choices/TRANSPARENCY';
import { ThemePreview } from '@ValenceScreens/components/ThemePreview/ThemePreview';
import { SettingInfo } from '@ValenceScreens/components/SettingInfo/SettingInfo';
import { SettingRow } from '@ValenceUI/SettingRow';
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
      <div className="flex flex-col gap-3 py-4">
        <span className="text-[0.9375rem] font-semibold leading-tight text-text">
          {say('common.theme')}
        </span>

        <ChoiceList
          look="tiles"
          label={say('common.theme')}
          choices={THEME_CHOICES.map((choice) => ({
            id: choice.id,
            title: choice.label,
            picture: <ThemePreview theme={choice.id} />,
          }))}
          value={choices.theme}
          onChoose={(chosen) => {
            change({ theme: readTheme(chosen) });
          }}
        />
      </div>

      <PluginThemeRow
        choice={choices.pluginTheme}
        onChoose={(pluginTheme) => {
          change({ pluginTheme });
        }}
      />

      <SettingRow
        title={say('common.accentColour')}
        description={say('screens.accountArea.short.accentColour')}
        info={
          <SettingInfo
            name={say('common.accentColour')}
            detail={say('screens.accountArea.yourProfileColourIsSetOnProfile')}
          />
        }
      >
        <SegmentedRow
          size="sm"
          fills
          className="w-64 max-w-full"
          tone="accent"
          label={say('common.accentColour')}
          value={accent}
          items={ACCENT_CHOICES}
          onSelect={(chosen) => {
            chooseFor(ACCENT, chosen);
          }}
        />
      </SettingRow>

      <SettingRow
        title={say('common.textSize')}
        description={say('screens.accountArea.short.textSize')}
      >
        <SegmentedRow
          size="sm"
          fills
          className="w-64 max-w-full"
          tone="accent"
          label={say('common.textSize')}
          value={textSize}
          items={TEXT_SIZE_CHOICES}
          onSelect={(chosen) => {
            chooseFor(TEXT_SIZE, chosen);
          }}
        />
      </SettingRow>

      <SettingRow
        title={say('common.movement')}
        description={say('screens.accountArea.short.movement')}
        info={
          <SettingInfo
            name={say('common.movement')}
            detail={say('screens.accountArea.profileSettings.followingTheMachineUsesWhateverYour')}
          />
        }
      >
        <SegmentedRow
          size="sm"
          fills
          className="w-64 max-w-full"
          tone="accent"
          label={say('common.movement')}
          value={choices.motion}
          items={MOTION_CHOICES}
          onSelect={(chosen) => {
            change({ motion: readMotion(chosen) });
          }}
        />
      </SettingRow>

      <SettingRow
        title={say('screens.accountArea.transparency')}
        description={say('screens.accountArea.short.transparency')}
        info={
          <SettingInfo
            name={say('screens.accountArea.transparency')}
            detail={say('screens.accountArea.reducedMakesSeeThroughPanelsSolid')}
          />
        }
      >
        <SegmentedRow
          size="sm"
          fills
          className="w-64 max-w-full"
          tone="accent"
          label={say('screens.accountArea.transparency')}
          value={transparency}
          items={MOTION_CHOICES}
          onSelect={(chosen) => {
            chooseFor(TRANSPARENCY, chosen);
          }}
        />
      </SettingRow>

      {isOnWindows ? (
        <SettingRow
          title={say('screens.accountArea.profileSettings.appIcon')}
          description={say('screens.accountArea.profileSettings.theIconOnTheTaskbar')}
        >
          <SegmentedRow
            size="sm"
            fills
            className="w-64 max-w-full"
            tone="accent"
            label={say('screens.accountArea.profileSettings.appIcon')}
            value={choices.appIcon}
            items={THEME_CHOICES}
            onSelect={(chosen) => {
              change({ appIcon: AppIconSchema.parse(chosen) });
            }}
          />
        </SettingRow>
      ) : null}
    </>
  );
};

DeviceLookRows.displayName = 'DeviceLookRows';

export { DeviceLookRows };
