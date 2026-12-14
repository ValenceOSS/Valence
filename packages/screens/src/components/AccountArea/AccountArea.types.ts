import type { PluginContributions } from '@ValenceContracts/schemas/Plugin';
import type { SessionUser } from '@ValenceContracts/schemas/Session';

type PluginAccountPage = {
  id: string;
  label: string;
  pluginId: string;
  pluginName: string;
  pageId: string;
};

type AccountAreaProps = {
  user: SessionUser;
  panel: string;
  onChanged: () => void;
  pluginPages?: readonly PluginAccountPage[];
  appPlugins?: PluginContributions['apps'];
};

export type { AccountAreaProps, PluginAccountPage };
