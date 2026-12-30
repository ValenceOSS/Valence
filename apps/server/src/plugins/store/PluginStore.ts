import type { Message } from '@ValenceI18n/MessageSchema';
import type { JsonValue } from '@ValenceContracts/schemas/JsonValue';
import type { PluginTrust } from '@ValenceContracts/schemas/Plugin';
import type { PluginManifest } from '@ValenceSDK/manifest/PluginManifestSchema';

type PluginSettingValues = Record<string, string | boolean | number>;

type InstalledRecord = {
  id: string;
  version: string;
  trust: PluginTrust;
  manifest: PluginManifest;
  packageBase64: string;
  sha256: string;
  isEnabled: boolean;
  settings: PluginSettingValues;
  installedBy: string | null;
  installedAt: string;
  updatedAt: string;
  problem: Message | null;
  previousVersion: string | null;
};

type ConnectionRecord = {
  pluginId: string;
  profileId: string;
  provider: string;
  accessToken: string;
  refreshToken: string | null;
  expiresAt: string | null;
  account: string | null;
};

type CredentialRecord = {
  id: string;
  pluginId: string;
  profileId: string;
  login: string;
  label: string;
  secretHash: string;
  sealedSecret: string;
  createdAt: string;
  lastUsedAt: string | null;
};

type PluginStore = {
  list: () => Promise<InstalledRecord[]>;
  read: (id: string) => Promise<InstalledRecord | null>;
  save: (
    record: Omit<InstalledRecord, 'installedAt' | 'updatedAt' | 'problem' | 'previousVersion'>,
  ) => Promise<void>;
  keepPrevious: (id: string) => Promise<boolean>;
  forgetPrevious: (id: string) => Promise<void>;
  readHooks: (pluginId: string) => Promise<Record<string, string>>;
  saveHook: (pluginId: string, hookId: string, secret: string) => Promise<void>;
  forgetHooksExcept: (pluginId: string, keep: readonly string[]) => Promise<void>;
  restorePrevious: (id: string) => Promise<boolean>;
  change: (
    id: string,
    changes: Partial<Pick<InstalledRecord, 'isEnabled' | 'settings' | 'problem'>>,
  ) => Promise<boolean>;
  remove: (id: string) => Promise<boolean>;
  readValue: (pluginId: string, key: string) => Promise<JsonValue | null>;
  writeValue: (pluginId: string, key: string, value: JsonValue, bytes: number) => Promise<void>;
  forgetValue: (pluginId: string, key: string) => Promise<void>;
  listKeys: (pluginId: string, prefix: string) => Promise<string[]>;
  bytesKept: (pluginId: string, except?: string) => Promise<number>;
  readConnection: (
    pluginId: string,
    profileId: string,
    provider: string,
  ) => Promise<ConnectionRecord | null>;
  connectionsOf: (pluginId: string) => Promise<ConnectionRecord[]>;
  saveConnection: (connection: ConnectionRecord) => Promise<void>;
  forgetConnection: (pluginId: string, profileId: string, provider: string) => Promise<boolean>;
  readSecret: (pluginId: string, profileId: string, key: string) => Promise<string | null>;
  writeSecret: (pluginId: string, profileId: string, key: string, sealed: string) => Promise<void>;
  forgetSecret: (pluginId: string, profileId: string, key: string) => Promise<void>;
  secretKeysOf: (pluginId: string, profileId: string) => Promise<string[]>;
  rememberProfile: (pluginId: string, profileId: string) => Promise<void>;
  saveCredential: (credential: CredentialRecord) => Promise<void>;
  credentialsOf: (pluginId: string, profileId: string) => Promise<CredentialRecord[]>;
  credentialCountOf: (pluginId: string) => Promise<number>;
  credentialByLogin: (pluginId: string, login: string) => Promise<CredentialRecord | null>;
  credentialBySecret: (pluginId: string, secretHash: string) => Promise<CredentialRecord | null>;
  forgetCredential: (pluginId: string, profileId: string, id: string) => Promise<boolean>;
  touchCredential: (id: string, at: string) => Promise<void>;
  profilesOf: (pluginId: string) => Promise<string[]>;
  chooseHomeRow: (
    pluginId: string,
    profileId: string,
    rowId: string,
    isChosen: boolean,
  ) => Promise<void>;
  homeRowsOf: (profileId: string) => Promise<{ pluginId: string; rowId: string }[]>;
  keptFromChild: (profileId: string) => Promise<string[]>;
  keepFromChild: (pluginId: string, profileId: string, isKept: boolean) => Promise<void>;
  manifests: () => Promise<{ id: string; isEnabled: boolean; manifest: PluginManifest }[]>;
};

export type {
  ConnectionRecord,
  CredentialRecord,
  InstalledRecord,
  PluginSettingValues,
  PluginStore,
};
