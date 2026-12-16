import { Smartphone } from '@keyline-icons/react-native';
import { CornerCard } from '@ValenceTv/components/CornerCard/CornerCard';
import type { StartedFromProps } from './StartedFrom.types';
import { say } from '@ValenceI18n/say';

/**
 * Which device started the film here, on a dark card in the top right corner, level with the
 * player's title, as the film begins, so the room knows a phone put it on.
 *
 * @param label - The device's own name, such as Dan's iPhone.
 */
const StartedFrom = ({ label }: StartedFromProps) => (
  <CornerCard icon={Smartphone} says={say('tv.player.startedFromLabel', { label })} />
);

StartedFrom.displayName = 'StartedFrom';

export { StartedFrom };
