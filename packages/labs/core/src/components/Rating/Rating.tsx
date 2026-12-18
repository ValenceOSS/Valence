import { Radio } from '@base-ui/react/radio';
import { RadioGroup } from '@base-ui/react/radio-group';
import { Star } from '@keyline-icons/react/fill';
import { useState } from 'react';
import type { RatingProps } from './Rating.types';
import './rating.css';

/** A rating out of five as a row of stars: a radio group to give one, or a fractional fill to show one, such as a 4.2 average. */
const Rating = ({
  value: valueProp,
  defaultValue = null,
  onValueChange,
  max = 5,
  size = 'md',
  readOnly = false,
  disabled = false,
  clearable = true,
  required,
  name,
  className,
  'aria-label': ariaLabel,
}: RatingProps) => {
  const [inner, setInner] = useState<number | null>(defaultValue);
  const value = valueProp === undefined ? inner : valueProp;
  const [hover, setHover] = useState<number | null>(null);
  const [wave, setWave] = useState({ to: 0, times: 0 });
  const stars = Array.from({ length: max }, (_, i) => i + 1);
  const cls = ['v-rating', className].filter(Boolean).join(' ');
  if (readOnly) {
    const shown = value ?? 0;
    return (
      <span
        className={cls}
        data-size={size}
        data-readonly=""
        role="img"
        aria-label={`${ariaLabel === undefined ? '' : `${ariaLabel}: `}${Number(shown.toFixed(1))} out of ${max}`}
      >
        {stars.map((n) => (
          <span key={n} className="v-rating-star">
            <Star className="v-rating-back" aria-hidden="true" />
            <span
              className="v-rating-clip"
              style={{ width: `${Math.round(Math.min(1, Math.max(0, shown - n + 1)) * 100)}%` }}
            >
              <Star className="v-rating-front" aria-hidden="true" />
            </span>
          </span>
        ))}
      </span>
    );
  }
  const set = (next: number | null) => {
    setInner(next);
    setWave((w) => ({ to: next ?? 0, times: w.times + 1 }));
    onValueChange?.(next);
  };
  const lit = hover ?? value ?? 0;
  return (
    <RadioGroup
      className={cls}
      data-size={size}
      data-previewing={hover !== null || undefined}
      value={value === null ? '' : String(value)}
      onValueChange={(v) => {
        const n = Number(v);
        if (Number.isFinite(n) && n > 0) set(n);
      }}
      disabled={disabled}
      required={required}
      name={name}
      aria-label={ariaLabel}
      onPointerLeave={() => setHover(null)}
    >
      {stars.map((n) => (
        <Radio.Root
          key={n}
          value={String(n)}
          className="v-rating-star"
          aria-label={`${n} star${n === 1 ? '' : 's'}`}
          data-lit={n <= lit || undefined}
          data-chosen={(value !== null && n <= value) || undefined}
          data-wave={(wave.times > 0 && n <= wave.to) || undefined}
          onPointerEnter={(e) => {
            if (e.pointerType === 'mouse') setHover(n);
          }}
          onFocus={(e) => {
            if (e.currentTarget.matches(':focus-visible')) setHover(n);
          }}
          onBlur={() => setHover(null)}
          onClick={() => {
            if (clearable && value === n) {
              set(null);
              setHover(null);
            }
          }}
        >
          <span
            key={n <= wave.to ? `wave-${wave.times}` : 'still'}
            className="v-rating-icon"
            style={{
              animationDelay: `${(n - 1) * 45}ms`,
              transitionDelay: hover !== null && n <= lit ? `${(n - 1) * 22}ms` : '0ms',
            }}
          >
            <Star aria-hidden="true" />
          </span>
        </Radio.Root>
      ))}
    </RadioGroup>
  );
};
Rating.displayName = 'Rating';

export { Rating };
