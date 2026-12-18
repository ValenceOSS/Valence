import { NumberField as BaseNumberField } from '@base-ui/react/number-field';
import { Minus, Plus } from '@keyline-icons/react';
import { useMemo, useState } from 'react';
import { Button } from '@ValenceLabs/core/components/Button/Button';
import { RollingText } from '@ValenceLabs/core/components/NumberField/components/RollingText/RollingText';
import type { NumberFieldProps } from './NumberField.types';
import './number-field.css';

/** A number set a step at a time between a least and a most: minus and plus on either side, the value between them rolling to its new digits, optionally written as something else such as a duration, with a ring of how far along it is and ready values beneath. */
const NumberField = ({
  label,
  value,
  defaultValue,
  onValueChange,
  min,
  max,
  step = 1,
  largeStep,
  format,
  ring = false,
  presets,
  lessLabel = 'Less',
  moreLabel = 'More',
  size = 'md',
  className,
}: NumberFieldProps) => {
  const [inner, setInner] = useState(defaultValue ?? min);
  const [typing, setTyping] = useState(false);
  const shown = value ?? inner;
  const set = (next: number) => {
    const kept = Math.min(max, Math.max(min, next));
    setInner(kept);
    onValueChange?.(kept);
  };
  const share = (shown - min) / Math.max(max - min, 1);
  const text = format === undefined ? String(shown) : format(shown);
  const widest = useMemo(() => {
    const all = new Set<string>();
    const gap = Math.max(step, (max - min) / 400);
    for (let n = min; n <= max; n += gap)
      all.add(format === undefined ? String(Math.round(n)) : format(Math.round(n)));
    all.add(format === undefined ? String(max) : format(max));
    const most = Math.max(...[...all].map((t) => t.length));
    return [...all].filter((t) => t.length >= most - 1).slice(-6);
  }, [min, max, step, format]);
  return (
    <div className={['v-num', className].filter(Boolean).join(' ')} data-size={size}>
      <BaseNumberField.Root
        className="v-num-root"
        value={shown}
        min={min}
        max={max}
        step={step}
        largeStep={largeStep}
        onValueChange={(next) => {
          if (next !== null) set(next);
        }}
      >
        <BaseNumberField.Group className="v-num-group" aria-label={label}>
          <BaseNumberField.Decrement
            render={
              <Button
                variant="ghost"
                shape="pill"
                size={size === 'lg' ? 'lg' : 'md'}
                icon={Minus}
                label={lessLabel}
                tooltip={false}
              />
            }
          />
          <span className="v-num-middle">
            {ring ? (
              <span
                className="v-num-ring"
                ref={(el) => el?.style.setProperty('--share', String(share))}
                aria-hidden="true"
              />
            ) : null}
            <span className="v-num-field">
              <BaseNumberField.Input
                className="v-num-input"
                aria-label={label}
                aria-valuetext={format === undefined ? undefined : text}
                data-typing={typing || undefined}
                onKeyDown={(event) => {
                  if (/^\d$/.test(event.key)) setTyping(true);
                  if (event.key === 'Enter' || event.key === 'Escape') setTyping(false);
                }}
                onBlur={() => setTyping(false)}
              />
              {widest.map((t) => (
                <span key={t} className="v-roll v-num-sizer" aria-hidden="true">
                  {t}
                </span>
              ))}
              {typing ? null : <RollingText text={text} value={shown} />}
            </span>
          </span>
          <BaseNumberField.Increment
            render={
              <Button
                variant="ghost"
                shape="pill"
                size={size === 'lg' ? 'lg' : 'md'}
                icon={Plus}
                label={moreLabel}
                tooltip={false}
              />
            }
          />
        </BaseNumberField.Group>
      </BaseNumberField.Root>
      {presets === undefined ? null : (
        <div
          className="v-num-presets"
          role="group"
          aria-label={`Ready values for ${label.toLowerCase()}`}
        >
          {presets.map((p) => (
            <Button
              key={p.value}
              variant="ghost"
              size="sm"
              pressed={p.value === shown}
              onClick={() => set(p.value)}
            >
              {p.label}
            </Button>
          ))}
        </div>
      )}
    </div>
  );
};
NumberField.displayName = 'NumberField';

export { NumberField };
