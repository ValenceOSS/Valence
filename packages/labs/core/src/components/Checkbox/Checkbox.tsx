import { Checkbox as BaseCheckbox } from '@base-ui/react/checkbox';
import { useId } from 'react';
import { CheckboxTick } from '@ValenceLabs/core/components/Checkbox/components/CheckboxTick/CheckboxTick';
import type { CheckboxProps } from './Checkbox.types';
import './checkbox.css';

/** A labelled box to tick, for a choice that's part of a form, drawing its tick on as it's ticked and a dash when it stands for a mix. */
const Checkbox = ({
  label,
  description,
  hideLabel = false,
  size = 'md',
  look = 'plain',
  className,
  ...rest
}: CheckboxProps) => {
  const descId = useId();
  return (
    <label
      className={['v-check', className].filter(Boolean).join(' ')}
      data-size={size}
      data-look={look}
      data-disabled={rest.disabled || undefined}
      data-parent={rest.parent || undefined}
    >
      <BaseCheckbox.Root
        {...rest}
        className="v-check-box"
        {...(description === undefined ? {} : { 'aria-describedby': descId })}
      >
        <BaseCheckbox.Indicator className="v-check-ind" keepMounted>
          <CheckboxTick />
        </BaseCheckbox.Indicator>
      </BaseCheckbox.Root>
      {label === undefined && description === undefined ? null : (
        <span className={hideLabel ? 'v-check-text sr-only' : 'v-check-text'}>
          {label === undefined ? null : <span className="v-check-label">{label}</span>}
          {description === undefined ? null : (
            <span id={descId} className="v-check-desc">
              {description}
            </span>
          )}
        </span>
      )}
    </label>
  );
};
Checkbox.displayName = 'Checkbox';

export { Checkbox };
