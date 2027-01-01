import { useEffect, useState } from "react";
import { Moon as MoonIcon, Sun as SunIcon } from "@keyline-icons/react";
import { Button } from "@ValenceLabs/core/components/Button/Button";
import { useSiteTheme } from "@ValenceLabs/core/functions/useSiteTheme";
import { t } from "@ValenceI18n/t";
import { keepSiteTheme } from "@ValenceLabs/screens/site/keepSiteTheme";
import { readSiteTheme } from "@ValenceLabs/screens/site/readSiteTheme";
import "@ValenceLabs/screens/site/themeToggle.css";

/**
 * Switches the whole site between light and dark from the bar: a sun while it is dark, to go light,
 * and a moon while it is light, to go dark. Once on the page it sets the visitor's own choice, or
 * their system's if they never made one, and each of the two turns into place as it is switched to.
 * A page drawn on a server follows the system until then, so the page it hydrates matches.
 */
const ThemeToggle = () => {
  const theme = useSiteTheme();
  const [hasSwitched, setHasSwitched] = useState(false);
  const next = theme === "dark" ? "light" : "dark";

  useEffect(() => {
    document.documentElement.setAttribute("data-theme", readSiteTheme());
  }, []);

  return (
    <Button
      variant="ghost"
      icon={theme === "dark" ? SunIcon : MoonIcon}
      label={t(next === "light" ? "ui.siteNav.switchToLightMode" : "ui.siteNav.switchToDarkMode")}
      className={
        hasSwitched ? "motion-safe:[&_svg]:animate-[v-theme-turn_0.4s_var(--ease-bounce)]" : ""
      }
      onClick={() => {
        setHasSwitched(true);
        keepSiteTheme(next);
        document.documentElement.setAttribute("data-theme", next);
      }}
    />
  );
};

ThemeToggle.displayName = "ThemeToggle";

export { ThemeToggle };
