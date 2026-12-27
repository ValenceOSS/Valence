import type { PluginEvent } from '@ValenceSDK/host/PluginDefinition';

/**
 * An event about a child as a plugin serving them is told of it: marked as a child's, and without
 * the account they belong to or the app and device they were on.
 *
 * @param event - What happened.
 * @returns What the plugin is told.
 */
const asAChilds = ({ accountId, client, ...event }: PluginEvent): PluginEvent => ({
  ...event,
  ...(accountId === undefined ? {} : { accountId: null }),
  ...(client === undefined ? {} : { client: null }),
  isChild: true,
});

export { asAChilds };
