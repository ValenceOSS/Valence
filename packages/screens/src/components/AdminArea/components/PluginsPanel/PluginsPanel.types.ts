import type { ObservabilitySearch } from '@ValenceClient/admin/ObservabilitySearchSchema';

type PluginsPanelProps = {
  onOpenLogs?: (search: ObservabilitySearch) => void;
};

export type { PluginsPanelProps };
