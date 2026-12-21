import { useRef, type KeyboardEvent, type PointerEvent } from 'react';
import { clamp } from '@ValenceLabs/core/components/ColourInput/clamp';
import { hexOfHsv } from '@ValenceCore/functions/hexOfHsv';
import type { Hsv } from '@ValenceLabs/core/components/ColourInput/ColourInput.types';

type ColourAreaProps = {
  hsv: Hsv;
  onChange: (next: Hsv) => void;
  label: string;
  disabled?: boolean | undefined;
};

/** The square of every shade of one hue: across for saturation, up for brightness, by pointer or arrow keys. */
const ColourArea = ({ hsv, onChange, label, disabled }: ColourAreaProps) => {
  const box = useRef<HTMLDivElement | null>(null);
  const place = (e: PointerEvent<HTMLDivElement>) => {
    const r = box.current?.getBoundingClientRect();
    if (r === undefined) return;
    onChange({
      ...hsv,
      saturation: clamp((e.clientX - r.left) / r.width),
      brightness: clamp(1 - (e.clientY - r.top) / r.height),
    });
  };
  const key = (e: KeyboardEvent<HTMLDivElement>) => {
    const step = e.shiftKey ? 0.1 : 0.01;
    const moves: Record<string, Partial<Hsv>> = {
      ArrowLeft: { saturation: clamp(hsv.saturation - step) },
      ArrowRight: { saturation: clamp(hsv.saturation + step) },
      ArrowUp: { brightness: clamp(hsv.brightness + step) },
      ArrowDown: { brightness: clamp(hsv.brightness - step) },
      Home: { saturation: 0 },
      End: { saturation: 1 },
      PageUp: { brightness: 1 },
      PageDown: { brightness: 0 },
    };
    const move = moves[e.key];
    if (move === undefined) return;
    e.preventDefault();
    onChange({ ...hsv, ...move });
  };
  return (
    <div
      className="relative h-40 rounded-[calc(30px*var(--round))] bg-hue bg-[linear-gradient(to_top,var(--color-black),transparent),linear-gradient(to_right,var(--color-white),transparent)] touch-none cursor-crosshair"
      ref={(el) => {
        box.current = el;
        el?.style.setProperty('--hue', String(hsv.hue));
      }}
      onPointerDown={(e) => {
        if (disabled) return;
        e.currentTarget.setPointerCapture(e.pointerId);
        e.currentTarget.querySelector<HTMLElement>('[role=slider]')?.focus();
        place(e);
      }}
      onPointerMove={(e) => {
        if (e.currentTarget.hasPointerCapture(e.pointerId)) place(e);
      }}
    >
      <span
        className="v-colour-thumb [corner-shape:round] absolute size-[18px] rounded-[50%] [translate:-50%_-50%] [box-shadow:0_0_0_2.5px_var(--color-white),0_0_0_3.5px_var(--colour-thumb-ring),0_2px_6px_var(--colour-thumb-shadow)] [outline:none] transition-[scale] duration-150 ease-[ease] focus-visible:[scale:1.2] focus-visible:[box-shadow:0_0_0_2.5px_var(--color-white),0_0_0_5px_var(--color-ring),0_2px_6px_var(--colour-thumb-shadow)]"
        role="slider"
        tabIndex={disabled ? -1 : 0}
        aria-label={label}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={Math.round(hsv.saturation * 100)}
        aria-valuetext={`Saturation ${Math.round(hsv.saturation * 100)}%, brightness ${Math.round(hsv.brightness * 100)}%`}
        onKeyDown={key}
        style={{
          left: `${hsv.saturation * 100}%`,
          top: `${(1 - hsv.brightness) * 100}%`,
          backgroundColor: hexOfHsv(hsv.hue, hsv.saturation, hsv.brightness),
        }}
      />
    </div>
  );
};
ColourArea.displayName = 'ColourArea';

export { ColourArea };
