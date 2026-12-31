import { ListGroup } from "@ValenceLabs/core/components/ListGroup/ListGroup";
import { ColourChoice } from "@ValenceScreens/components/ColourChoice/ColourChoice";
import { PROFILE_COLOURS } from "@ValenceContracts/schemas/ViewerProfile";
import { t } from "@ValenceI18n/t";
import type { ColourRailProps } from "@ValenceScreens/components/ColourRail/ColourRail.types";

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
 * The colour behind somebody's face, named and offered as swatches spread across the row with the
 * field for any other colour at its end.
 *
 * @param value - The colour chosen.
 * @param onChange - Told of each colour chosen.
 */
const ColourRail = ({ value, onChange }: ColourRailProps) => (
  <ListGroup title={t("common.colour")}>
    <ColourChoice
      className="w-full p-1"
      label={t("common.colour")}
      value={value}
      presets={OFFERED_COLOURS}
      onChange={onChange}
    />
  </ListGroup>
);

ColourRail.displayName = "ColourRail";

export { ColourRail };
