import { Button } from "@ValenceLabs/core/components/Button/Button";
import { ListRow } from "@ValenceLabs/core/components/ListRow/ListRow";
import { SettingInfo } from "@ValenceScreens/components/SettingInfo/SettingInfo";
import {
  RECOMMENDED_QUALITY_SIZES,
  VIDEO_QUALITIES,
} from "@ValenceContracts/schemas/QualityProfile";
import { QUALITY_NAMES } from "@ValenceScreens/components/AdminArea/QUALITY_NAMES";
import { videoQualityIdOf } from "@ValenceContracts/functions/videoQualityIdOf";
import { SizeField } from "@ValenceScreens/components/AdminArea/components/ProfileEditor/components/SizeField/SizeField";
import type { QualitySize } from "@ValenceContracts/schemas/QualityProfile";
import type { QualitySizesProps } from "@ValenceScreens/components/AdminArea/components/ProfileEditor/components/QualitySizes/QualitySizes.types";
import { t } from "@ValenceI18n/t";

/**
 * The smallest and largest a release may be for each quality the profile takes, an hour of it, the
 * way Radarr's quality settings are, each typed in gigabytes or megabytes an hour, chosen at the
 * end of its own box, so an exact size can be given, and left empty for no limit. A largest size no
 * more than the smallest is said so on its row.
 * Only the qualities a profile takes are shown, in its order, beneath the setting's row, and the
 * sizes TRaSH's guides recommend can be put back at any time from the row. A cinema recording has no size limits of its own.
 *
 * @param label - What the setting is called.
 * @param detail - What it decides, a press away beside its name.
 * @param qualities - The qualities the profile takes, best first.
 * @param sizes - The limits kept for each quality.
 * @param onChange - Told the limits as they change.
 */
const QualitySizes = ({ label, detail, qualities, sizes, onChange }: QualitySizesProps) => {
  const shown = qualities.flatMap((id) =>
    VIDEO_QUALITIES.filter(
      (quality) => videoQualityIdOf(quality.source, quality.resolution) === id,
    ),
  );

  const change = (next: QualitySize) => {
    onChange([
      ...sizes.filter((size) => size.source !== next.source || size.resolution !== next.resolution),
      ...(next.minMb === null && next.maxMb === null ? [] : [next]),
    ]);
  };

  return (
    <div className="flex flex-col">
      <ListRow title={label} info={<SettingInfo name={label} detail={detail} />}>
        <Button
          variant="secondary"
          size="sm"
          onClick={() => {
            onChange([...RECOMMENDED_QUALITY_SIZES]);
          }}
        >
          {t("screens.profileEditor.qualitySizes.useTRaSHsRecommendedSizes")}
        </Button>
      </ListRow>

      {shown.length === 0 ? (
        <p className="pb-3 font-body text-sm text-muted">
          {t("screens.profileEditor.qualitySizes.allowAQualityToSetItsSize")}
        </p>
      ) : (
        <div className="valence-well mb-3 flex flex-col rounded-xl px-3.5 py-2">
          <div className="grid grid-cols-[1fr_10rem_10rem] items-center gap-3 pb-1.5 text-xs text-muted">
            <span />
            <span>{t("screens.profileEditor.qualitySizes.smallest")}</span>
            <span>{t("screens.profileEditor.qualitySizes.largest")}</span>
          </div>

          <ul
            aria-label={t("screens.profileEditor.qualitySizes.sizesForEachQuality")}
            className="flex flex-col divide-y divide-[var(--surface-line)]"
          >
            {shown.map((quality) => {
              const name = `${QUALITY_NAMES[quality.source]} ${QUALITY_NAMES[quality.resolution]}`;
              const size = sizes.find(
                (one) => one.source === quality.source && one.resolution === quality.resolution,
              ) ?? { ...quality, minMb: null, maxMb: null };
              const isBackwards =
                size.minMb !== null && size.maxMb !== null && size.maxMb <= size.minMb;

              return (
                <li
                  key={name}
                  className="grid grid-cols-[1fr_10rem_10rem] items-center gap-x-3 gap-y-1 py-2"
                >
                  <span className="truncate text-sm font-medium text-text">{name}</span>

                  <SizeField
                    label={t("screens.profileEditor.qualitySizes.smallestForName", { name })}
                    megabytes={size.minMb}
                    onChange={(minMb) => {
                      change({ ...size, minMb });
                    }}
                  />

                  <SizeField
                    label={t("screens.profileEditor.qualitySizes.largestForName", { name })}
                    megabytes={size.maxMb}
                    onChange={(maxMb) => {
                      change({ ...size, maxMb });
                    }}
                  />

                  {isBackwards ? (
                    <p role="alert" className="col-span-3 text-xs text-error">
                      {t("screens.profileEditor.readProfileForm.theLargestSizeHasToBe")}
                    </p>
                  ) : null}
                </li>
              );
            })}
          </ul>
        </div>
      )}
    </div>
  );
};

QualitySizes.displayName = "QualitySizes";

export { QualitySizes };
