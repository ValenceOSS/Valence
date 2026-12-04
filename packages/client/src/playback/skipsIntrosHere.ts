import type { PartyPlayback } from '@ValenceClient/party/PartyPlayback';

/**
 * Whether this player skips intros by itself: where the profile watching chose it, and, in a watch
 * party, only for its host, whose skip moves the whole room so everybody stays together.
 *
 * @param isOn - Whether the profile watching chose to skip intros.
 * @param party - The watch party this viewing is part of, where it is part of one.
 * @returns Whether it skips them.
 */
const skipsIntrosHere = ({
  isOn,
  party,
}: {
  isOn: boolean;
  party: Pick<PartyPlayback, 'isHost'> | null | undefined;
}): boolean => isOn && (party === null || party === undefined || party.isHost);

export { skipsIntrosHere };
