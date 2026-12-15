import { ScrollRail } from '@ValenceUI/ScrollRail';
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
  <div className="flex min-w-0 flex-[1_1_12rem] flex-col gap-1.5">
    <span className="text-[0.9375rem] font-semibold leading-tight text-text">
      {say('common.colour')}
    </span>

    <ScrollRail className="-m-1.5">
      <ColourChoice
        className="min-h-9 w-max flex-nowrap p-1.5 [&>*]:shrink-0"
        label={say('common.colour')}
        value={value}
        presets={OFFERED_COLOURS}
        onChange={onChange}
      />
    </ScrollRail>
  </div>
);

ColourRail.displayName = 'ColourRail';

export { ColourRail };
