import { mayServeChild } from "@ValenceServer/plugins/children/mayServeChild";
import type { PluginHost, PluginPerson } from "@ValenceServer/plugins/broker/PluginHost";
import type { InstalledRecord, PluginStore } from "@ValenceServer/plugins/store/PluginStore";

/**
 * The person behind a profile as one plugin may know them: nobody where there is no such profile,
 * and nobody where it is a child's that the plugin may not serve, so to that plugin the child does
 * not exist.
 *
 * @param from - The host that reads profiles, and the store that knows what is turned off.
 * @param plugin - The plugin asking.
 * @param profileId - The profile.
 * @returns The person, or nothing.
 */
const personForPlugin = async (
  from: {
    host: Pick<PluginHost, "profiles">;
    store: Pick<PluginStore, "keptFromChild">;
  },
  plugin: Pick<InstalledRecord, "id" | "manifest">,
  profileId: string,
): Promise<PluginPerson | null> => {
  const person = await from.host.profiles.read(profileId);

  if (person === null || !person.isChild) {
    return person;
  }

  return mayServeChild(plugin, await from.store.keptFromChild(profileId)) ? person : null;
};

export { personForPlugin };
