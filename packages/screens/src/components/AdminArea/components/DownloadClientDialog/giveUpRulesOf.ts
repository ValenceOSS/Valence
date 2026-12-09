import { PROTOCOL_OF_CLIENT } from '@ValenceContracts/schemas/DownloadClient';
import type {
  DownloadClientKind,
  DownloadClientPlugin,
} from '@ValenceContracts/schemas/DownloadClient';
import type { GiveUpRules } from '@ValenceContracts/schemas/GiveUpRules';

const TORRENT_RULES = [
  'metadataMinutes',
  'stalledMinutes',
  'slowMinutes',
  'refusesUnknownFiles',
] as const;

const OTHER_RULES = ['slowMinutes'] as const;

/**
 * The rules a client's downloads can be given up by. Only a torrent waits for its metadata, stalls
 * for want of peers, or shows its files before it downloads them, so a client that fetches anything
 * else is only ever given up on for being too slow.
 *
 * @param kind - What kind of client it is.
 * @param plugin - The plugin's client it is, where it is one.
 * @returns The rules, in the order they are shown.
 */
const giveUpRulesOf = (
  kind: DownloadClientKind,
  plugin: Pick<DownloadClientPlugin, 'protocol'> | null,
): readonly (keyof GiveUpRules)[] =>
  (kind === 'plugin' ? plugin?.protocol : PROTOCOL_OF_CLIENT[kind]) === 'torrent'
    ? TORRENT_RULES
    : OTHER_RULES;

export { giveUpRulesOf };
