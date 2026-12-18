import { Input as BaseInput } from '@base-ui/react/input';
import { Fragment, useState } from 'react';
import type { OtpInputProps } from './OtpInput.types';
import '@ValenceLabs/core/components/Input/input.css';
import './otp-input.css';

const clean = (text: string, kind: 'numeric' | 'alphanumeric', max: number) =>
  (kind === 'numeric'
    ? text.replace(/\D/g, '')
    : text.replace(/[^0-9a-z]/gi, '').toUpperCase()
  ).slice(0, max);

/** A short code typed one character to a box, such as a sign-in code or a PIN, with one real input beneath so pasting and autofill work. */
const OtpInput = ({
  length = 6,
  grow,
  kind = 'numeric',
  mask = false,
  groupSize,
  size = 'md',
  value: valueProp,
  defaultValue = '',
  onValueChange,
  onComplete,
  className,
  autoComplete,
  onFocus,
  onBlur,
  ...rest
}: OtpInputProps) => {
  const max = grow?.max ?? length;
  const min = grow?.min ?? length;
  const [inner, setInner] = useState(() => clean(defaultValue, kind, max));
  const value = valueProp ?? inner;
  const [focused, setFocused] = useState(false);
  const count = Math.min(max, Math.max(min, value.length + (grow && value.length >= min ? 1 : 0)));
  const active = Math.min(value.length, count - 1);
  const change = (raw: string) => {
    const next = clean(raw, kind, max);
    if (next === value) return;
    setInner(next);
    onValueChange?.(next);
    if (next.length === max || (grow === undefined && next.length === length)) onComplete?.(next);
  };
  return (
    <span
      className={['v-otp', className].filter(Boolean).join(' ')}
      data-size={size}
      data-mask={mask || undefined}
    >
      <span className="v-otp-slots" aria-hidden="true">
        {Array.from({ length: count }, (_, i) => (
          <Fragment key={i}>
            {groupSize !== undefined && i > 0 && i % groupSize === 0 ? (
              <span className="v-otp-gap">–</span>
            ) : null}
            <span
              className="v-input v-otp-slot"
              data-size={size}
              data-filled={i < value.length || undefined}
              data-active={(focused && i === active) || undefined}
              data-new={i >= min || undefined}
            >
              {i < value.length ? (
                <span key={`${i}-${value[i]}`} className="v-otp-char">
                  {mask ? '' : value[i]}
                </span>
              ) : focused && i === active ? (
                <span className="v-otp-caret" />
              ) : null}
            </span>
          </Fragment>
        ))}
      </span>
      <BaseInput
        {...rest}
        className="v-otp-input"
        value={value}
        onValueChange={(v: string) => change(v)}
        inputMode={kind === 'numeric' ? 'numeric' : 'text'}
        autoComplete={autoComplete ?? (mask ? 'current-password' : 'one-time-code')}
        autoCapitalize={kind === 'alphanumeric' ? 'characters' : 'off'}
        spellCheck={false}
        maxLength={max}
        minLength={min}
        pattern={kind === 'numeric' ? `[0-9]{${min},${max}}` : `[0-9A-Za-z]{${min},${max}}`}
        type={mask ? 'password' : 'text'}
        onFocus={(e) => {
          setFocused(true);
          onFocus?.(e);
        }}
        onBlur={(e) => {
          setFocused(false);
          onBlur?.(e);
        }}
        onSelect={(e) => {
          const t = e.currentTarget;
          if (t.selectionStart !== t.value.length)
            t.setSelectionRange(t.value.length, t.value.length);
        }}
      />
    </span>
  );
};
OtpInput.displayName = 'OtpInput';

export { OtpInput };
