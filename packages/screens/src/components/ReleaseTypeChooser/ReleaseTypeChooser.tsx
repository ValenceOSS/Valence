import { Select } from "@ValenceLabs/core/components/Select/Select";
import { SelectItem } from "@ValenceLabs/core/components/SelectItem/SelectItem";
import { PanelCardInfo } from "@ValenceScreens/components/PanelCardInfo/PanelCardInfo";
import { RELEASE_TYPES } from "@ValenceContracts/schemas/MediaRequest";
import { RELEASE_TYPE_NAMES } from "@ValenceClient/requests/RELEASE_TYPE_NAMES";
import type { ReleaseTypeChooserProps } from "@ValenceScreens/components/ReleaseTypeChooser/ReleaseTypeChooser.types";
import { t } from "@ValenceI18n/t";

/**
 * Which kinds of an artist's releases to fetch, now and as new ones come out — albums, EPs,
 * singles, live records and compilations — chosen from one field, in the order they are offered,
 * with what the choice means behind an icon beside it.
 *
 * @param value - The kinds chosen.
 * @param onChange - Told the kinds as they change, in the order they are offered.
 */
const ReleaseTypeChooser = ({ value, onChange }: ReleaseTypeChooserProps) => (
  <div className="flex items-center gap-1.5">
    <Select
      multiple
      aria-label={t("common.releases")}
      size="sm"
      placeholder={t("common.none")}
      className="flex-1"
      value={[...value]}
      onValueChange={(next) => {
        onChange(RELEASE_TYPES.filter((type) => next.includes(type)));
      }}
    >
      {RELEASE_TYPES.map((type) => (
        <SelectItem key={type} value={type}>
          {RELEASE_TYPE_NAMES[type].label}
        </SelectItem>
      ))}
    </Select>

    <PanelCardInfo
      label={t("screens.adminArea.statStrip.aboutLabel", { label: t("common.releases") })}
      detail={t("screens.releaseTypeChooser.whichOfTheirReleasesAreFetched")}
    />
  </div>
);

ReleaseTypeChooser.displayName = "ReleaseTypeChooser";

export { ReleaseTypeChooser };
