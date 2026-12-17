import { Input as BaseInput } from '@base-ui/react/input';
import { useId, useState } from 'react';
import { useInputGroup } from '@ValenceLabs/core/components/InputGroup/InputGroupContext';
import { useRestrict } from './useRestrict';
import type { InputProps } from './Input.types';
import './input.css';
import { assignRef } from '@ValenceLabs/core/functions/assignRef';

/** A single line of text at Button's heights and corners: a box, a bare underline, or nothing at all inside a box drawn by something else. */
const Input = ({
  size: sizeProp,
  shape: shapeProp,
  look = 'box',
  shadow = false,
  allow,
  fit = false,
  icon: Icon,
  unit,
  end,
  code = false,
  className,
  ...rest
}: InputProps) => {
  const group = useInputGroup();
  const size = sizeProp ?? group?.size ?? 'md';
  const shape = shapeProp ?? group?.shape ?? 'rounded';
  const unitId = useId();
  const [control, setControl] = useState<HTMLInputElement | null>(null);
  useRestrict(control, { allow, min: rest.min, max: rest.max });
  const { ref, ...props } = rest;
  return (
    <span
      className={['v-input', className].filter(Boolean).join(' ')}
      data-size={size}
      data-shape={shape}
      data-look={look}
      data-shadow={shadow || undefined}
      data-fit={fit || undefined}
      data-code={code || undefined}
    >
      {Icon === undefined ? null : <Icon className="v-input-icon" aria-hidden="true" />}
      <BaseInput
        {...props}
        ref={(node: HTMLInputElement | null) => {
          setControl(node);
          assignRef(ref, node);
        }}
        className="v-input-control"
        {...(unit === undefined
          ? {}
          : { 'aria-describedby': [props['aria-describedby'], unitId].filter(Boolean).join(' ') })}
        spellCheck={code ? false : props.spellCheck}
      />
      {unit === undefined ? null : (
        <span id={unitId} className="v-input-unit">
          {unit}
        </span>
      )}
      {end === undefined ? null : <span className="v-input-end">{end}</span>}
    </span>
  );
};
Input.displayName = 'Input';

export { Input };
