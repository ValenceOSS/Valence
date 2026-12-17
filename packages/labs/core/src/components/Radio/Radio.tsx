import { Radio as BaseRadio } from '@base-ui/react/radio';
import { Check } from '@keyline-icons/react';
import { useId } from 'react';
import { useRadioLook } from '@ValenceLabs/core/components/RadioGroup/useRadioLook';
import type { RadioProps } from '@ValenceLabs/core/components/RadioGroup/RadioGroup.types';

/** One option of a RadioGroup, drawn in the group's look. */
const Radio = ({ value, label, description, aside, picture, colour, disabled }: RadioProps) => {
  const look = useRadioLook();
  const descId = useId();
  const labelId = useId();
  const described = description === undefined ? {} : { 'aria-describedby': descId };
  if (look === 'swatches') {
    return (
      <BaseRadio.Root
        value={value}
        disabled={disabled}
        className="v-radio-swatch"
        aria-label={label}
        title={label}
        style={{ backgroundColor: colour ?? value }}
      >
        <BaseRadio.Indicator className="v-radio-swatch-ring" keepMounted />
      </BaseRadio.Root>
    );
  }
  if (look === 'rows' || look === 'tiles') {
    return (
      <BaseRadio.Root
        value={value}
        disabled={disabled}
        className="v-radio-item"
        data-look={look}
        {...described}
      >
        {picture === undefined ? null : (
          <span className="v-radio-picture" aria-hidden="true">
            {picture}
          </span>
        )}
        <span className="v-radio-text">
          <span className="v-radio-label">{label}</span>
          {description === undefined ? null : (
            <span id={descId} className="v-radio-desc">
              {description}
            </span>
          )}
        </span>
        {aside === undefined ? null : <span className="v-radio-aside">{aside}</span>}
        <BaseRadio.Indicator className="v-radio-check" keepMounted>
          <Check aria-hidden="true" />
        </BaseRadio.Indicator>
      </BaseRadio.Root>
    );
  }
  return (
    <label className="v-radio" data-disabled={disabled || undefined}>
      <BaseRadio.Root
        value={value}
        disabled={disabled}
        className="v-radio-dot"
        aria-labelledby={labelId}
        {...described}
      >
        <BaseRadio.Indicator className="v-radio-pip" keepMounted />
      </BaseRadio.Root>
      <span className="v-radio-text">
        <span id={labelId} className="v-radio-label">
          {label}
        </span>
        {description === undefined ? null : (
          <span id={descId} className="v-radio-desc">
            {description}
          </span>
        )}
      </span>
    </label>
  );
};
Radio.displayName = 'Radio';

export { Radio };
