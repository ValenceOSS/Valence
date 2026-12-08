import { ClientGiveUpRulesSchema } from '@ValenceContracts/schemas/GiveUpRules';
import type { ClientGiveUpRules, GiveUpRules } from '@ValenceContracts/schemas/GiveUpRules';

/**
 * A client's own rules with one of them set, or handed back to the default where it is set to
 * nothing, so the client keeps only what it says for itself.
 *
 * @param rules - What the client says for itself now.
 * @param key - The rule.
 * @param value - What the client says for it, or undefined to follow the default.
 * @returns The client's rules.
 */
const withOwnRule = <Key extends keyof GiveUpRules>(
  rules: ClientGiveUpRules,
  key: Key,
  value: GiveUpRules[Key] | undefined,
): ClientGiveUpRules =>
  ClientGiveUpRulesSchema.parse({
    ...Object.fromEntries(Object.entries(rules).filter(([name]) => name !== key)),
    ...(value === undefined ? {} : { [key]: value }),
  });

export { withOwnRule };
