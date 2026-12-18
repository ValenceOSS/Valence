import { Switch as BaseSwitch } from '@base-ui/react/switch';
import { useId, useState } from 'react';
import type { SwitchProps } from './Switch.types';
import './switch.css';

/** One setting that's on or off and takes effect at once, its long knob stretching as it slides and settling when it arrives. */
const Switch = ({
  label,
  description,
  hideLabel = false,
  icon: Icon,
  size = 'xs',
  look = 'plain',
  tone = 'page',
  className,
  onCheckedChange,
  ...rest
}: SwitchProps) => {
  const descId = useId();
  const [moves, setMoves] = useState(0);
  return (
    <label
      className={['v-switch', className].filter(Boolean).join(' ')}
      data-size={size}
      data-look={look}
      data-tone={tone}
      data-disabled={rest.disabled || undefined}
    >
      {Icon === undefined ? null : <Icon className="v-switch-icon" aria-hidden="true" />}
      {label === undefined && description === undefined ? null : (
        <span className={hideLabel ? 'v-switch-text sr-only' : 'v-switch-text'}>
          {label === undefined ? null : <span className="v-switch-label">{label}</span>}
          {description === undefined ? null : (
            <span id={descId} className="v-switch-desc">
              {description}
            </span>
          )}
        </span>
      )}
      <BaseSwitch.Root
        {...rest}
        className="v-switch-track"
        onCheckedChange={(checked, details) => {
          setMoves((m) => m + 1);
          onCheckedChange?.(checked, details);
        }}
        {...(description === undefined ? {} : { 'aria-describedby': descId })}
      >
        <BaseSwitch.Thumb
          className="v-switch-knob"
          data-moved={moves === 0 ? undefined : moves % 2 === 0 ? 'b' : 'a'}
        />
      </BaseSwitch.Root>
    </label>
  );
};
Switch.displayName = 'Switch';

export { Switch };
