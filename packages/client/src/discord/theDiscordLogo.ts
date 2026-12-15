import type { DiscordLook } from '@ValenceContracts/schemas/DiscordPresence';

const LOGOS = { light: 'valence-desktop', dark: 'valence-desktop-dark' } as const;

const DEV_LOGOS = { light: 'valence-desktop-dev', dark: 'valence-desktop-dev-dark' } as const;

/**
 * The Rich Presence key of the Valence logo a Discord status wears.
 *
 * A build still being worked on wears the dev logo unless the profile chose otherwise, so its status
 * is not mistaken for a release's; a release always wears the release logo, whatever was chosen in a
 * dev build.
 *
 * @param look - Whether the profile chose the light logo or the dark one, and the dev one in a dev
 *   build.
 * @param isADevBuild - Whether this is a build still being worked on.
 * @returns The key, as registered against the Discord application.
 */
const theDiscordLogo = (
  { logo, showsDevLogo }: Pick<DiscordLook, 'logo' | 'showsDevLogo'>,
  isADevBuild: boolean,
): string => (isADevBuild && showsDevLogo ? DEV_LOGOS : LOGOS)[logo];

export { theDiscordLogo };
