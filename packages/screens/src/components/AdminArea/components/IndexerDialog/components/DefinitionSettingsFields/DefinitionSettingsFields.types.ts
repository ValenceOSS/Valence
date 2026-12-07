import type { ReactNode } from 'react';
import type { IndexerSettings } from '@ValenceContracts/schemas/Indexer';
import type { IndexerDefinitionSetting } from '@ValenceContracts/schemas/IndexerDefinition';

type DefinitionSettingsFieldsProps = {
  settings: readonly IndexerDefinitionSetting[];
  values: IndexerSettings;
  secretsSet: readonly string[];
  onChange: (name: string, value: string | boolean) => void;
  children?: ReactNode;
};

export type { DefinitionSettingsFieldsProps };
