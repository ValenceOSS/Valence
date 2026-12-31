import { Puzzle as PuzzleIcon } from "@keyline-icons/react/fill";
import { Icon } from "@ValenceLabs/core/components/Icon/Icon";
import type { PluginLogoProps } from "@ValenceScreens/components/AdminArea/components/PluginsPanel/components/PluginLogo/PluginLogo.types";

/**
 * A plugin's own icon, or a puzzle piece where it has none or names one from outside this server.
 *
 * @param iconUrl - Where its icon is, on this server.
 */
const PluginLogo = ({ iconUrl }: PluginLogoProps) =>
  iconUrl === null || !iconUrl.startsWith("/api/") ? (
    <span className="flex size-10 items-center justify-center rounded-[calc(14px*var(--round))] bg-wash text-muted">
      <Icon of={PuzzleIcon} size={18} tone="inherit" />
    </span>
  ) : (
    <img src={iconUrl} alt="" className="size-10 rounded-[calc(14px*var(--round))] object-cover" />
  );

PluginLogo.displayName = "PluginLogo";

export { PluginLogo };
