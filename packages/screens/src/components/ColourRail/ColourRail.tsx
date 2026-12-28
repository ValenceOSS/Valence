import { ListGroup } from '@ValenceLabs/core/components/ListGroup/ListGroup';
import { ScrollArea } from '@ValenceLabs/core/components/ScrollArea/ScrollArea';
import { ColourChoice } from '@ValenceScreens/components/ColourChoice/ColourChoice';
import { PROFILE_COLOURS } from '@ValenceContracts/schemas/ViewerProfile';
import { say } from '@ValenceI18n/say';
import type { ColourRailProps } from './ColourRail.types';

const OFFERED_COLOURS = [
  PROFILE_COLOURS[0],
  PROFILE_COLOURS[1],
  PROFILE_COLOURS[6],
  PROFILE_COLOURS[2],
  PROFILE_COLOURS[8],
  PROFILE_COLOURS[3],
  PROFILE_COLOURS[4],
  PROFILE_COLOURS[11],
  PROFILE_COLOURS[5],
];

/**
 * The colour behind somebody's face, named and offered as swatches that scroll sideways on a rail
 * with its own scrollbar rather than wrapping, set beside their name.
 *
 * @param value - The colour chosen.
 * @param onChange - Told of each colour chosen.
 */
const ColourRail = ({ value, onChange }: ColourRailProps) => (
  <ListGroup title={say('common.colour')}>
    <ScrollArea direction="horizontal" fade={16}>
      <ColourChoice
        className="w-max flex-nowrap p-1"
        label={say('common.colour')}
        value={value}
        presets={OFFERED_COLOURS}
        onChange={onChange}
      />
    </ScrollArea>
  </ListGroup>
);

ColourRail.displayName = 'ColourRail';

export { ColourRail };
