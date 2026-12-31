import { Monitor as MonitorIcon, Moon as MoonIcon, Sun as SunIcon } from "@keyline-icons/react";
import { Button } from "@ValenceLabs/core/components/Button/Button";
import { readTheme } from "@ValenceClient/shell/theme";
import { useTheme } from "@ValenceClient/shell/useTheme";
import { THEME_CHOICES } from "@ValenceScreens/theme/themeChoices";
import { t } from "@ValenceI18n/t";
import type { WayInThemeButtonProps } from "@ValenceScreens/components/WayInThemeButton/WayInThemeButton.types";

const THEME_ICONS = { system: MonitorIcon, light: SunIcon, dark: MoonIcon } as const;

/**
 * The theme on the way in, as one quiet icon that moves on to the next choice each time it is
 * pressed: following the system, light, then dark.
 *
 * @param className - Extra classes for where the caller places it.
 */
const WayInThemeButton = ({ className }: WayInThemeButtonProps) => {
  const { theme, choose } = useTheme();

  return (
    <Button
      icon={THEME_ICONS[theme]}
      label={`${t("common.theme")}: ${THEME_CHOICES.find((choice) => choice.id === theme)?.label ?? ""}`}
      morph={false}
      {...(className === undefined ? {} : { className })}
      onClick={() => {
        const at = THEME_CHOICES.findIndex((choice) => choice.id === theme);
        const next = THEME_CHOICES[(at + 1) % THEME_CHOICES.length];

        if (next !== undefined) {
          choose(readTheme(next.id));
        }
      }}
    />
  );
};

WayInThemeButton.displayName = "WayInThemeButton";

export { WayInThemeButton };
