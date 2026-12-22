import type { InstalledRecord } from '@ValenceServer/plugins/store/PluginStore';

/**
 * Whether a plugin may serve a child's profile: only one whose manifest says it is suitable for
 * children, and only while the account's owner has not turned it off for that child.
 *
 * @param plugin - The plugin.
 * @param keptAway - The plugins turned off for that child.
 * @returns Whether it may.
 */
const mayServeChild = (
  plugin: Pick<InstalledRecord, 'id' | 'manifest'>,
  keptAway: readonly string[],
): boolean => plugin.manifest.suitableForChildren === true && !keptAway.includes(plugin.id);

export { mayServeChild };
