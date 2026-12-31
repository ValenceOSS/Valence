import { Plus as PlusIcon, X as XIcon } from "@keyline-icons/react/fill";
import { Button } from "@ValenceLabs/core/components/Button/Button";
import { Input } from "@ValenceLabs/core/components/Input/Input";
import { ListRow } from "@ValenceLabs/core/components/ListRow/ListRow";
import { Select } from "@ValenceLabs/core/components/Select/Select";
import { SelectItem } from "@ValenceLabs/core/components/SelectItem/SelectItem";
import { Toggle } from "@ValenceLabs/core/components/Toggle/Toggle";
import { SettingInfo } from "@ValenceScreens/components/SettingInfo/SettingInfo";
import {
  HDR_FORMATS,
  RELEASE_SOURCES,
  RESOLUTIONS,
  VIDEO_CODECS,
} from "@ValenceContracts/schemas/ParsedRelease";
import { FORMAT_CONDITION_KINDS } from "@ValenceContracts/schemas/QualityProfile";
import { QUALITY_NAMES } from "@ValenceScreens/components/AdminArea/QUALITY_NAMES";
import type {
  FormatCondition,
  FormatConditionKind,
} from "@ValenceContracts/schemas/QualityProfile";
import type { HdrFormat, VideoCodec } from "@ValenceContracts/schemas/ParsedRelease";
import type {
  CustomFormatsProps,
  FormatDraft,
} from "@ValenceScreens/components/AdminArea/components/ProfileEditor/components/CustomFormats/CustomFormats.types";
import { t } from "@ValenceI18n/t";

const KIND_NAMES: Readonly<Record<FormatConditionKind, string>> = {
  words: t("common.words"),
  group: t("screens.profileEditor.customFormats.releaseGroup"),
  codec: t("screens.profileEditor.customFormats.videoCodec"),
  hdr: t("screens.profileEditor.customFormats.hdr"),
  source: t("common.source"),
  resolution: t("common.resolution"),
  language: t("common.language"),
  size: t("screens.profileEditor.customFormats.sizeInGb"),
};

const KIND_OPTIONS = FORMAT_CONDITION_KINDS.map((id) => ({ id, label: KIND_NAMES[id] }));

const CODEC_NAMES: Readonly<Record<VideoCodec, string>> = {
  h266: "H.266",
  av1: "AV1",
  h265: "H.265 (HEVC)",
  h264: "H.264",
  xvid: "XviD",
  mpeg2: "MPEG-2",
};

const HDR_NAMES: Readonly<Record<HdrFormat, string>> = {
  dolbyVision: t("client.library.describeRange.dolbyVision"),
  hdr10plus: "HDR10+",
  hdr10: "HDR10",
  hlg: "HLG",
};

const CHOICES: Partial<Record<FormatConditionKind, readonly { id: string; label: string }[]>> = {
  codec: VIDEO_CODECS.map((id) => ({ id, label: CODEC_NAMES[id] })),
  hdr: HDR_FORMATS.map((id) => ({ id, label: HDR_NAMES[id] })),
  source: RELEASE_SOURCES.map((id) => ({ id, label: QUALITY_NAMES[id] })),
  resolution: RESOLUTIONS.map((id) => ({ id, label: QUALITY_NAMES[id] })),
};

const HINTS: Partial<Record<FormatConditionKind, string>> = {
  words: t("screens.profileEditor.customFormats.wordsHint"),
  group: "FLUX",
  language: "en",
  size: t("screens.profileEditor.customFormats.sizeHint"),
};

const A_CONDITION: FormatCondition = {
  kind: "words",
  value: "",
  isNegated: false,
  isRequired: false,
};

/**
 * One condition of a custom format, as one line: what it checks, the value it looks for — chosen
 * from a list where there is one, such as a codec, and typed otherwise — whether it is turned round
 * or required, each a toggle that says whether it is on, and a cross to take it away.
 *
 * @param condition - The condition.
 * @param onChange - Told the condition as it changes.
 * @param onRemove - Told to remove it.
 */
const ConditionRow = ({
  condition,
  onChange,
  onRemove,
}: {
  condition: FormatCondition;
  onChange: (condition: FormatCondition) => void;
  onRemove: () => void;
}) => {
  const choices = CHOICES[condition.kind];

  return (
    <li className="flex flex-wrap items-center gap-2 py-2.5">
      <div className="w-40">
        <Select
          size="sm"
          aria-label={t("screens.profileEditor.customFormats.checks")}
          value={condition.kind}
          onValueChange={(next) => {
            const kind = FORMAT_CONDITION_KINDS.find((one) => one === next);

            if (kind !== undefined) {
              onChange({ ...condition, kind, value: CHOICES[kind]?.[0]?.id ?? "" });
            }
          }}
        >
          {KIND_OPTIONS.map((option) => (
            <SelectItem key={option.id} value={option.id}>
              {option.label}
            </SelectItem>
          ))}
        </Select>
      </div>

      {choices === undefined ? (
        <Input
          size="sm"
          aria-label={t("screens.profileEditor.customFormats.value")}
          value={condition.value}
          onValueChange={(value) => {
            onChange({ ...condition, value });
          }}
          placeholder={HINTS[condition.kind] ?? ""}
          className="min-w-36 flex-1"
        />
      ) : (
        <div className="min-w-36 flex-1">
          <Select
            size="sm"
            aria-label={t("screens.profileEditor.customFormats.value")}
            value={condition.value}
            onValueChange={(value) => {
              if (value !== null) {
                onChange({ ...condition, value });
              }
            }}
          >
            {choices.map((option) => (
              <SelectItem key={option.id} value={option.id}>
                {option.label}
              </SelectItem>
            ))}
          </Select>
        </div>
      )}

      <span className="flex items-center gap-1">
        <Toggle
          variant="ghost"
          size="xs"
          pressed={condition.isNegated}
          onPressedChange={(isNegated) => {
            onChange({ ...condition, isNegated });
          }}
        >
          {t("screens.profileEditor.customFormats.doesNotMatch")}
        </Toggle>

        <Toggle
          variant="ghost"
          size="xs"
          pressed={condition.isRequired}
          onPressedChange={(isRequired) => {
            onChange({ ...condition, isRequired });
          }}
        >
          {t("screens.profileEditor.customFormats.required")}
        </Toggle>

        <Button
          variant="ghost"
          size="xs"
          icon={XIcon}
          label={t("screens.profileEditor.customFormats.removeThisCondition")}
          onClick={onRemove}
        />
      </span>
    </li>
  );
};

ConditionRow.displayName = "ConditionRow";

/**
 * A quality profile's custom formats, the way Sonarr's are, as one row of its settings with the
 * formats beneath: each a name, a score, and the conditions a release must meet to match it — every
 * required one and at least one of the rest — a line to a condition. Formats are added from the row
 * and taken away by their cross, and so are their conditions within them.
 *
 * @param label - What the setting is called.
 * @param detail - What it decides, a press away beside its name.
 * @param formats - The formats, as the form holds them.
 * @param onChange - Told the formats as they change.
 */
const CustomFormats = ({ label, detail, formats, onChange }: CustomFormatsProps) => {
  const changeAt = (at: number, format: FormatDraft) => {
    onChange(formats.map((one, index) => (index === at ? format : one)));
  };

  return (
    <div className="flex flex-col">
      <ListRow
        title={label}
        info={<SettingInfo name={label} detail={detail} />}
        {...(formats.length === 0
          ? { description: t("screens.profileEditor.customFormats.noFormatsYet") }
          : {})}
      >
        <Button
          variant="secondary"
          size="sm"
          icon={PlusIcon}
          onClick={() => {
            onChange([...formats, { name: "", score: "0", conditions: [A_CONDITION] }]);
          }}
        >
          {t("screens.profileEditor.customFormats.addAFormat")}
        </Button>
      </ListRow>

      {formats.length === 0 ? null : (
        <ul className="flex flex-col gap-3 pb-4">
          {formats.map((format, at) => {
            const named =
              format.name.trim() === ""
                ? t("screens.profileEditor.customFormats.thisFormat")
                : format.name.trim();

            return (
              <li key={at} className="valence-well flex flex-col rounded-xl px-3.5 pt-3 pb-2">
                <div className="flex items-center gap-2">
                  <Input
                    size="sm"
                    aria-label={t("screens.profileEditor.customFormats.formatName")}
                    value={format.name}
                    placeholder={t("screens.profileEditor.customFormats.formatName")}
                    onValueChange={(name) => {
                      changeAt(at, { ...format, name });
                    }}
                    className="min-w-0 flex-1"
                  />

                  <span aria-hidden className="ps-1 text-xs text-muted">
                    {t("screens.profileEditor.customFormats.score")}
                  </span>
                  <Input
                    size="sm"
                    aria-label={t("screens.profileEditor.customFormats.score")}
                    type="number"
                    value={format.score}
                    onValueChange={(score) => {
                      changeAt(at, { ...format, score });
                    }}
                    className="w-24"
                  />

                  <Button
                    variant="ghost"
                    size="xs"
                    icon={XIcon}
                    label={t("common.forgetName", { name: named })}
                    onClick={() => {
                      onChange(formats.filter((_one, index) => index !== at));
                    }}
                  />
                </div>

                <ul className="mt-1 flex flex-col divide-y divide-[var(--surface-line)]">
                  {format.conditions.map((condition, index) => (
                    <ConditionRow
                      key={index}
                      condition={condition}
                      onChange={(next) => {
                        changeAt(at, {
                          ...format,
                          conditions: format.conditions.map((one, place) =>
                            place === index ? next : one,
                          ),
                        });
                      }}
                      onRemove={() => {
                        changeAt(at, {
                          ...format,
                          conditions: format.conditions.filter((_one, place) => place !== index),
                        });
                      }}
                    />
                  ))}
                </ul>

                <span>
                  <Button
                    variant="ghost"
                    size="xs"
                    icon={PlusIcon}
                    onClick={() => {
                      changeAt(at, { ...format, conditions: [...format.conditions, A_CONDITION] });
                    }}
                  >
                    {t("screens.profileEditor.customFormats.addACondition")}
                  </Button>
                </span>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
};

CustomFormats.displayName = "CustomFormats";

export { CustomFormats };
