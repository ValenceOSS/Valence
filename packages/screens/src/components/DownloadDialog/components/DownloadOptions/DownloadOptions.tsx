import { TriangleAlert as TriangleAlertIcon } from "@keyline-icons/react";
import { Alert } from "@ValenceLabs/core/components/Alert/Alert";
import { Radio } from "@ValenceLabs/core/components/Radio/Radio";
import { RadioGroup } from "@ValenceLabs/core/components/RadioGroup/RadioGroup";
import { formatBytes } from "@ValenceCore/functions/formatBytes";
import { judgeFreeSpace } from "@ValenceCore/functions/judgeFreeSpace";
import { t } from "@ValenceI18n/t";
import type { DownloadOptionsProps } from "@ValenceScreens/components/DownloadDialog/components/DownloadOptions/DownloadOptions.types";

/**
 * The sizes a download can be made in, what each costs, and whether the chosen one fits on this
 * device.
 *
 * @param options - What the server offered.
 * @param chosen - The size somebody chose, or nothing for the first on offer.
 * @param onChoose - Told when a size is chosen.
 * @param isOfASeries - Whether the sizes are for a whole programme, and so only about.
 * @param freeBytes - How much room this device has, where it is known.
 */
const DownloadOptions = ({
  options,
  chosen,
  onChoose,
  isOfASeries,
  freeBytes,
}: DownloadOptionsProps) => {
  const picked =
    options.find((one) => one.quality === chosen) ??
    options.find((one) => !one.isAboveLimit) ??
    null;
  const verdict = judgeFreeSpace({ bytes: picked?.bytes ?? null, freeBytes });

  return (
    <>
      <RadioGroup
        label={t("screens.downloadDialog.howLargeToMakeIt")}
        hideLabel
        look="rows"
        value={picked?.quality ?? null}
        onValueChange={(id) => {
          const found = options.find((option) => option.quality === id);

          if (found !== undefined) {
            onChoose(found.quality);
          }
        }}
      >
        {options.map((option) => {
          const note = option.isAboveLimit
            ? t("common.aboveYourLimit")
            : option.wouldTranscode
              ? t("screens.downloadDialog.converted")
              : null;

          return (
            <Radio
              key={option.quality}
              value={option.quality}
              label={option.label}
              description={
                note === null ? (
                  option.meaning
                ) : (
                  <>
                    {option.meaning} · <span>{note}</span>
                  </>
                )
              }
              disabled={!option.savesSpace || option.isAboveLimit}
              aside={
                <span className="flex max-w-40 flex-col items-end gap-0.5">
                  <span className="text-sm font-semibold text-text tabular-nums">
                    {option.bytes === null
                      ? t("screens.downloadDialog.sizeUnknown")
                      : isOfASeries
                        ? t("screens.downloadDialog.aboutSize", {
                            size: formatBytes(option.bytes),
                          })
                        : formatBytes(option.bytes)}
                  </span>

                  {option.comparison === null ? null : (
                    <span className="text-xs text-muted">{option.comparison}</span>
                  )}
                </span>
              }
            />
          );
        })}
      </RadioGroup>

      {verdict === "unknown" ? null : verdict === "fits" ? (
        <p className="mt-4 text-sm text-muted">
          {t("screens.downloadDialog.valueAndThisDeviceHasValue2", {
            value: formatBytes(picked?.bytes ?? 0),
            value2: formatBytes(freeBytes ?? 0),
          })}
        </p>
      ) : (
        <Alert
          className="mt-4"
          tone={verdict === "willNotFit" ? "error" : "warning"}
          icon={TriangleAlertIcon}
          title={
            verdict === "willNotFit"
              ? t("screens.downloadDialog.thatWillNotFit")
              : t("screens.downloadDialog.thatIsMostOfWhatIs")
          }
        >
          {verdict === "willNotFit"
            ? t("screens.downloadDialog.itNeedsValueAndThisDevice", {
                value: formatBytes(picked?.bytes ?? 0),
                value2: formatBytes(freeBytes ?? 0),
              })
            : t("screens.downloadDialog.valueOfTheValue2FreeOn", {
                value: formatBytes(picked?.bytes ?? 0),
                value2: formatBytes(freeBytes ?? 0),
              })}
        </Alert>
      )}
    </>
  );
};

DownloadOptions.displayName = "DownloadOptions";

export { DownloadOptions };
