import { Slider as BaseSlider } from '@base-ui/react/slider';
import { useState } from 'react';
import type { StepSliderProps } from './StepSlider.types';
import './step-slider.css';

/** A choice between a few ordered steps, such as how hard to try, made by sliding along a rail of dots: the fill runs to the chosen step with a bar at its end, the step's name is told above and what it means below. */
const StepSlider = ({
  label,
  steps,
  value,
  defaultValue,
  onValueChange,
  className,
}: StepSliderProps) => {
  const [inner, setInner] = useState(defaultValue ?? steps[0]?.value ?? '');
  const chosen = value ?? inner;
  const at = Math.max(
    0,
    steps.findIndex((s) => s.value === chosen),
  );
  const step = steps[at];
  const last = Math.max(steps.length - 1, 1);
  return (
    <div className={['v-ss', className].filter(Boolean).join(' ')}>
      <p className="v-ss-name" aria-hidden="true">
        <span key={step?.value}>{step?.label}</span>
      </p>
      <BaseSlider.Root
        className="v-ss-root"
        min={0}
        max={last}
        step={1}
        value={at}
        onValueChange={(next) => {
          const picked = steps[next];
          if (picked === undefined) return;
          setInner(picked.value);
          onValueChange?.(picked.value);
        }}
      >
        <BaseSlider.Control className="v-ss-control">
          <BaseSlider.Track className="v-ss-track">
            {steps.map((s, i) => (
              <span
                key={s.value}
                className="v-ss-dot"
                data-filled={i < at || undefined}
                data-chosen={i === at || undefined}
                ref={(el) => el?.style.setProperty('--at', String(i / last))}
                aria-hidden="true"
              />
            ))}
            <BaseSlider.Indicator className="v-ss-fill" />
            <BaseSlider.Thumb
              className="v-ss-thumb"
              aria-label={label}
              getAriaValueText={(_, i) => steps[i]?.label ?? ''}
            />
          </BaseSlider.Track>
        </BaseSlider.Control>
      </BaseSlider.Root>
      {step?.detail === undefined ? null : (
        <p className="v-ss-detail" aria-live="polite">
          {step.detail}
        </p>
      )}
    </div>
  );
};
StepSlider.displayName = 'StepSlider';

export { StepSlider };
