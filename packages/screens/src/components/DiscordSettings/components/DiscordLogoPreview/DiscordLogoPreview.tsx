import { DISCORD_PICTURES } from "@ValenceScreens/components/DiscordSettings/DISCORD_PICTURES";
import type { DiscordLogoPreviewProps } from "@ValenceScreens/components/DiscordSettings/components/DiscordLogoPreview/DiscordLogoPreview.types";

/**
 * One of the Valence logos a Discord status can wear, drawn as Discord draws it on a status card,
 * for choosing between them by sight.
 *
 * @param logo - The logo's Rich Presence key, such as `valence-desktop-dark`.
 */
const DiscordLogoPreview = ({ logo }: DiscordLogoPreviewProps) => (
  <span className="flex h-16 w-full items-center justify-center overflow-hidden rounded-lg bg-surface ring-1 ring-line">
    <img src={DISCORD_PICTURES[logo] ?? logo} alt="" className="size-10 rounded-md object-cover" />
  </span>
);

DiscordLogoPreview.displayName = "DiscordLogoPreview";

export { DiscordLogoPreview };
