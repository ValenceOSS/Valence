import { FramedPicture } from "@ValenceLabs/core/components/FramedPicture/FramedPicture";
import { Radio } from "@ValenceLabs/core/components/Radio/Radio";
import { RadioGroup } from "@ValenceLabs/core/components/RadioGroup/RadioGroup";
import { PICTURE_ASPECTS } from "@ValenceContracts/constants/PICTURE_ASPECTS";
import { toneOfFilter } from "@ValenceContracts/functions/toneOfFilter";
import { PHOTO_FILTERS } from "@ValenceContracts/schemas/ViewerProfile";
import { PHOTO_FILTER_NAMES } from "@ValenceClient/profiles/PHOTO_FILTER_NAMES";
import type { PhotoFiltersProps } from "@ValenceScreens/components/FaceEditor/components/PhotoFilters/PhotoFilters.types";
import { t } from "@ValenceI18n/t";

/**
 * Every filter a photo can be drawn in, each shown on the photo itself as a card, the chosen one ringed.
 *
 * @param picture - The photo's address, or null while there is none, when the filters are out of use.
 * @param frame - Where the photo sits, so each card shows what the face would.
 * @param chosen - The filter in use.
 * @param onChoose - Told a filter was chosen.
 */
const PhotoFilters = ({ picture, frame, chosen, onChoose }: PhotoFiltersProps) => (
  <RadioGroup
    look="cards"
    label={t("ui.dataTable.filter")}
    hideLabel
    value={chosen}
    disabled={picture === null}
    onValueChange={(next) => {
      const filter = PHOTO_FILTERS.find((one) => one === next);

      if (filter !== undefined) {
        onChoose(filter);
      }
    }}
  >
    {PHOTO_FILTERS.map((filter) => (
      <Radio
        key={filter}
        value={filter}
        label={t(PHOTO_FILTER_NAMES[filter])}
        {...(picture === null
          ? {}
          : {
              picture: (
                <FramedPicture
                  src={picture}
                  frame={frame}
                  aspect={PICTURE_ASPECTS.face}
                  tone={toneOfFilter(filter)}
                />
              ),
            })}
      />
    ))}
  </RadioGroup>
);

PhotoFilters.displayName = "PhotoFilters";

export { PhotoFilters };
