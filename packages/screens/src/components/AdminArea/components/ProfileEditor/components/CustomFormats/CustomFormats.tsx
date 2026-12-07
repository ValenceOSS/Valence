import { Plus as PlusIcon, X as XIcon } from '@keyline-icons/react/fill';
import { Button } from '@ValenceUI/Button';
import { Icon } from '@ValenceUI/Icon';
import { SelectField } from '@ValenceUI/SelectField';
import { SettingRow } from '@ValenceUI/SettingRow';
import { SettingInfo } from '@ValenceScreens/components/SettingInfo/SettingInfo';
import { TextField } from '@ValenceUI/TextField';
import {
  HDR_FORMATS,
  RELEASE_SOURCES,
  RESOLUTIONS,
  VIDEO_CODECS,
} from '@ValenceContracts/schemas/ParsedRelease';
import { FORMAT_CONDITION_KINDS } from '@ValenceContracts/schemas/QualityProfile';
import { QUALITY_NAMES } from '@ValenceScreens/components/AdminArea/QUALITY_NAMES';
import type {
  FormatCondition,
  FormatConditionKind,
} from '@ValenceContracts/schemas/QualityProfile';
import type { HdrFormat, VideoCodec } from '@ValenceContracts/schemas/ParsedRelease';
import type { CustomFormatsProps, FormatDraft } from './CustomFormats.types';
import { say } from '@ValenceI18n/say';

const KIND_NAMES: Readonly<Record<FormatConditionKind, string>> = {
  words: say('common.words'),
  group: say('screens.profileEditor.customFormats.releaseGroup'),
  codec: say('screens.profileEditor.customFormats.videoCodec'),
  hdr: say('screens.profileEditor.customFormats.hdr'),
  source: say('common.source'),
  resolution: say('common.resolution'),
  language: say('common.language'),
  size: say('screens.profileEditor.customFormats.sizeInGb'),
};

const KIND_OPTIONS = FORMAT_CONDITION_KINDS.map((id) => ({ id, label: KIND_NAMES[id] }));

const CODEC_NAMES: Readonly<Record<VideoCodec, string>> = {
  h266: 'H.266',
  av1: 'AV1',
  h265: 'H.265 (HEVC)',
  h264: 'H.264',
  xvid: 'XviD',
  mpeg2: 'MPEG-2',
};

const HDR_NAMES: Readonly<Record<HdrFormat, string>> = {
  dolbyVision: say('client.library.describeRange.dolbyVision'),
  hdr10plus: 'HDR10+',
  hdr10: 'HDR10',
  hlg: 'HLG',
};

const CHOICES: Partial<Record<FormatConditionKind, readonly { id: string; label: string }[]>> = {
  codec: VIDEO_CODECS.map((id) => ({ id, label: CODEC_NAMES[id] })),
  hdr: HDR_FORMATS.map((id) => ({ id, label: HDR_NAMES[id] })),
  source: RELEASE_SOURCES.map((id) => ({ id, label: QUALITY_NAMES[id] })),
  resolution: RESOLUTIONS.map((id) => ({ id, label: QUALITY_NAMES[id] })),
};

const HINTS: Partial<Record<FormatConditionKind, string>> = {
  words: say('screens.profileEditor.customFormats.wordsHint'),
  group: 'FLUX',
  language: 'en',
  size: say('screens.profileEditor.customFormats.sizeHint'),
};

const A_CONDITION: FormatCondition = {
  kind: 'words',
  value: '',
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
      <SelectField
        label={say('screens.profileEditor.customFormats.checks')}
        isLabelHidden
        size="sm"
        options={KIND_OPTIONS}
        value={condition.kind}
        onSelect={(next) => {
          const kind = FORMAT_CONDITION_KINDS.find((one) => one === next);

          if (kind !== undefined) {
            onChange({ ...condition, kind, value: CHOICES[kind]?.[0]?.id ?? '' });
          }
        }}
        className="w-40"
      />

      {choices === undefined ? (
        <TextField
          label={say('screens.profileEditor.customFormats.value')}
          isLabelHidden
          size="sm"
          value={condition.value}
          onValueChange={(value) => {
            onChange({ ...condition, value });
          }}
          placeholder={HINTS[condition.kind] ?? ''}
          className="min-w-36 flex-1"
        />
      ) : (
        <SelectField
          label={say('screens.profileEditor.customFormats.value')}
          isLabelHidden
          size="sm"
          options={[...choices]}
          value={condition.value}
          onSelect={(value) => {
            onChange({ ...condition, value });
          }}
          className="min-w-36 flex-1"
        />
      )}

      <span className="flex items-center gap-1">
        <Button
          variant={condition.isNegated ? 'secondary' : 'ghost'}
          size="xs"
          aria-pressed={condition.isNegated}
          hasTooltip={false}
          onClick={() => {
            onChange({ ...condition, isNegated: !condition.isNegated });
          }}
        >
          {say('screens.profileEditor.customFormats.doesNotMatch')}
        </Button>

        <Button
          variant={condition.isRequired ? 'secondary' : 'ghost'}
          size="xs"
          aria-pressed={condition.isRequired}
          hasTooltip={false}
          onClick={() => {
            onChange({ ...condition, isRequired: !condition.isRequired });
          }}
        >
          {say('screens.profileEditor.customFormats.required')}
        </Button>

        <Button
          isIconOnly
          variant="ghost"
          size="xs"
          label={say('screens.profileEditor.customFormats.removeThisCondition')}
          onClick={onRemove}
        >
          <Icon of={XIcon} size={14} />
        </Button>
      </span>
    </li>
  );
};

ConditionRow.displayName = 'ConditionRow';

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
      <SettingRow
        title={label}
        info={<SettingInfo name={label} detail={detail} />}
        {...(formats.length === 0
          ? { description: say('screens.profileEditor.customFormats.noFormatsYet') }
          : {})}
      >
        <Button
          variant="secondary"
          size="sm"
          onClick={() => {
            onChange([...formats, { name: '', score: '0', conditions: [A_CONDITION] }]);
          }}
        >
          {say('screens.profileEditor.customFormats.addAFormat')}
          <Icon of={PlusIcon} size={14} />
        </Button>
      </SettingRow>

      {formats.length === 0 ? null : (
        <ul className="flex flex-col gap-3 pb-4">
          {formats.map((format, at) => {
            const named =
              format.name.trim() === ''
                ? say('screens.profileEditor.customFormats.thisFormat')
                : format.name.trim();

            return (
              <li key={at} className="valence-well flex flex-col rounded-xl px-3.5 pt-3 pb-2">
                <div className="flex items-center gap-2">
                  <TextField
                    label={say('screens.profileEditor.customFormats.formatName')}
                    isLabelHidden
                    size="sm"
                    value={format.name}
                    placeholder={say('screens.profileEditor.customFormats.formatName')}
                    onValueChange={(name) => {
                      changeAt(at, { ...format, name });
                    }}
                    className="min-w-0 flex-1"
                  />

                  <span aria-hidden className="ps-1 text-xs text-text-muted">
                    {say('screens.profileEditor.customFormats.score')}
                  </span>
                  <TextField
                    label={say('screens.profileEditor.customFormats.score')}
                    isLabelHidden
                    size="sm"
                    type="number"
                    value={format.score}
                    onValueChange={(score) => {
                      changeAt(at, { ...format, score });
                    }}
                    className="w-24"
                  />

                  <Button
                    isIconOnly
                    variant="ghost"
                    size="xs"
                    label={say('common.forgetName', { name: named })}
                    onClick={() => {
                      onChange(formats.filter((_one, index) => index !== at));
                    }}
                  >
                    <Icon of={XIcon} size={14} />
                  </Button>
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
                    onClick={() => {
                      changeAt(at, { ...format, conditions: [...format.conditions, A_CONDITION] });
                    }}
                  >
                    {say('screens.profileEditor.customFormats.addACondition')}
                    <Icon of={PlusIcon} size={13} />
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

CustomFormats.displayName = 'CustomFormats';

export { CustomFormats };
