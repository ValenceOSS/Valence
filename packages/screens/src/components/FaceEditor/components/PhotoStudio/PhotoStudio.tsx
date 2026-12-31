import { RotateCcw as ResetIcon } from "@keyline-icons/react";
import { Button } from "@ValenceLabs/core/components/Button/Button";
import { Section } from "@ValenceLabs/core/components/Section/Section";
import { Slider } from "@ValenceLabs/core/components/Slider/Slider";
import { cn } from "@ValenceLabs/core/functions/cn";
import { MOST_FRAME_ZOOM } from "@ValenceContracts/constants/MOST_FRAME_ZOOM";
import { isUnframed } from "@ValenceCore/pictures/isUnframed";
import { PhotoFilters } from "@ValenceScreens/components/FaceEditor/components/PhotoFilters/PhotoFilters";
import type { PhotoStudioProps } from "@ValenceScreens/components/FaceEditor/components/PhotoStudio/PhotoStudio.types";
import { t } from "@ValenceI18n/t";

const UNFRAMED = { zoom: 1, x: 0, y: 0 };

/**
 * The classes that grey a part out while there is no picture for it to work on.
 *
 * @param picture - The picture, or nothing.
 * @returns The classes.
 */
const GREYED = (picture: string | null): string =>
  cn("transition-opacity motion-reduce:transition-none", picture === null && "opacity-40");

/**
 * How a picture of one's own — a photograph or a GIF — is placed: how near it is drawn, with a way
 * back to the middle, and the filter it is drawn in, greyed and out of use until there is a picture.
 *
 * @param picture - The picture's address, or null while there is none to place.
 * @param filter - The filter it is drawn in.
 * @param frame - Where it sits and how near.
 * @param onFrame - Told it was placed elsewhere.
 * @param onFilter - Told another filter was chosen.
 */
const PhotoStudio = ({ picture, filter, frame, onFrame, onFilter }: PhotoStudioProps) => (
  <>
    <Section
      title={t("common.zoom")}
      actions={
        <Button
          variant="ghost"
          size="sm"
          icon={ResetIcon}
          disabled={picture === null || isUnframed(frame)}
          onClick={() => {
            onFrame(UNFRAMED);
          }}
        >
          {t("common.resetPosition")}
        </Button>
      }
    >
      <div aria-disabled={picture === null} className={GREYED(picture)}>
        <Slider
          aria-label={t("common.zoom")}
          value={Math.round((frame.zoom - 1) * 100)}
          max={(MOST_FRAME_ZOOM - 1) * 100}
          valueLabel={(at) => `${(1 + at / 100).toFixed(2)}×`}
          disabled={picture === null}
          onValueChange={(at) => {
            onFrame({ ...frame, zoom: 1 + at / 100 });
          }}
        />
      </div>
    </Section>

    <Section title={t("ui.dataTable.filter")}>
      <div aria-disabled={picture === null} className={GREYED(picture)}>
        <PhotoFilters picture={picture} frame={frame} chosen={filter} onChoose={onFilter} />
      </div>
    </Section>
  </>
);

PhotoStudio.displayName = "PhotoStudio";

export { PhotoStudio };
