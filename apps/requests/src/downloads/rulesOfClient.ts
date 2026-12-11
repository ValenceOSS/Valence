import type { ClientGiveUpRules, GiveUpRules } from '@ValenceContracts/schemas/GiveUpRules';

/**
 * When a client's downloads are given up on: each rule the client sets for itself, and the default
 * for every rule it leaves alone. A wait the client sets to never giving up stays that way, rather
 * than falling back to the default.
 *
 * @param defaults - The rules every client follows unless it says otherwise.
 * @param own - What the client says for itself, where it says anything.
 * @returns The rules its downloads are judged by.
 */
const rulesOfClient = (defaults: GiveUpRules, own: ClientGiveUpRules | undefined): GiveUpRules => ({
  metadataMinutes:
    own?.metadataMinutes === undefined ? defaults.metadataMinutes : own.metadataMinutes,
  stalledMinutes: own?.stalledMinutes === undefined ? defaults.stalledMinutes : own.stalledMinutes,
  slowMinutes: own?.slowMinutes === undefined ? defaults.slowMinutes : own.slowMinutes,
  refusesUnknownFiles:
    own?.refusesUnknownFiles === undefined ? defaults.refusesUnknownFiles : own.refusesUnknownFiles,
});

export { rulesOfClient };
