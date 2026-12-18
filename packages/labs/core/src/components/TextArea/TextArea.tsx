import { Field } from '@base-ui/react/field';
import { useState, type ChangeEvent } from 'react';
import type { TextAreaProps } from './TextArea.types';
import '@ValenceLabs/core/components/Input/input.css';
import './textarea.css';

const NEARLY = 0.9;

/** Several lines of text in the same box as an Input: at a fixed number of rows, or a line high and growing as it is written up to a most, with a count of what's left once it nears a limit. */
const TextArea = ({
  size = 'md',
  shadow = false,
  code = false,
  grow = false,
  rows = 3,
  most = 12,
  limit,
  limitLabel = (count, max) => `${count} of ${max}`,
  className,
  value,
  defaultValue,
  onChange,
  ...rest
}: TextAreaProps) => {
  const [inner, setInner] = useState(String(defaultValue ?? ''));
  const text = value === undefined ? inner : String(value);
  const count = [...text].length;
  const over = limit !== undefined && count > limit;
  const near = limit !== undefined && count >= limit * NEARLY;
  return (
    <span
      className={['v-input', 'v-textarea', className].filter(Boolean).join(' ')}
      data-size={size}
      data-shadow={shadow || undefined}
      data-code={code || undefined}
      data-grow={grow || undefined}
      data-over={over || undefined}
      ref={(el) => el?.style.setProperty('--most', String(most))}
    >
      <Field.Control
        render={
          <textarea
            rows={grow ? 1 : rows}
            spellCheck={!code}
            value={value}
            defaultValue={value === undefined ? defaultValue : undefined}
            onChange={(event: ChangeEvent<HTMLTextAreaElement>) => {
              setInner(event.target.value);
              onChange?.(event);
            }}
            aria-invalid={over || undefined}
            {...rest}
          />
        }
        className="v-input-control"
      />
      {limit === undefined ? null : (
        <span
          className="v-textarea-count"
          data-near={near || undefined}
          aria-live={near ? 'polite' : 'off'}
        >
          {limitLabel(count, limit)}
        </span>
      )}
    </span>
  );
};
TextArea.displayName = 'TextArea';

export { TextArea };
