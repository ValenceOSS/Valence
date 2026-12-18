import { Input as BaseInput } from '@base-ui/react/input';
import { Popover } from '@base-ui/react/popover';
import { Pipette } from '@keyline-icons/react';
import { useLayoutEffect, useRef, useState } from 'react';
import { Button } from '@ValenceLabs/core/components/Button/Button';
import { closeMorph } from '@ValenceLabs/core/animations/closeMorph';
import { openMorph } from '@ValenceLabs/core/animations/openMorph';
import { overlaps } from '@ValenceLabs/core/animations/overlaps';
import { useInputGroup } from '@ValenceLabs/core/components/InputGroup/useInputGroup';
import { Radio } from '@ValenceLabs/core/components/Radio/Radio';
import { RadioGroup } from '@ValenceLabs/core/components/RadioGroup/RadioGroup';
import { Slider } from '@ValenceLabs/core/components/Slider/Slider';
import { ColourArea } from '@ValenceLabs/core/components/ColourInput/components/ColourArea/ColourArea';
import { parseHex } from './parseHex';
import { toHex } from './toHex';
import { toHsv } from './toHsv';
import type { Hsv, ColourInputProps } from './ColourInput.types';
import { BLACK } from './BLACK';
import { STARTING_COLOUR } from './STARTING_COLOUR';
import '@ValenceLabs/core/components/Input/input.css';
import '@ValenceLabs/core/components/Dropdown/dropdown.css';
import './colour-input.css';
import { cn } from '@ValenceLabs/core/functions/cn';
import { dropdownPopupStyles } from '@ValenceLabs/core/components/Dropdown/dropdownPopupStyles';
import { dropdownPositionerStyles } from '@ValenceLabs/core/components/Dropdown/dropdownPositionerStyles';

/** Where a colour is chosen: an Input holding its hex code, with a swatch that opens a panel of shades, hues, ready colours and an eyedropper. */
const ColourInput = ({
  value: valueProp,
  defaultValue = STARTING_COLOUR,
  onValueChange,
  presets = [],
  size: sizeProp,
  shape: shapeProp,
  shadow = false,
  disabled = false,
  readOnly = false,
  required,
  name,
  placeholder = '#rrggbb',
  className,
  'aria-label': ariaLabel,
}: ColourInputProps) => {
  const group = useInputGroup();
  const size = sizeProp ?? group?.size ?? 'md';
  const shape = shapeProp ?? group?.shape ?? 'rounded';
  const [inner, setInner] = useState(() => parseHex(defaultValue) ?? BLACK);
  const value = parseHex(valueProp ?? inner) ?? BLACK;
  const [hsv, setHsv] = useState<Hsv>(() => toHsv(value));
  const [draft, setDraft] = useState<string | null>(null);
  const [open, setOpen] = useState(false);
  const [box, setBox] = useState<HTMLSpanElement | null>(null);
  const [pop, setPop] = useState<HTMLDivElement | null>(null);
  const opened = useRef(false);
  const presetHexes = presets.map((p) => parseHex(p)).filter((p): p is string => p !== null);
  const [seenValue, setSeenValue] = useState(value);
  if (value !== seenValue) {
    setSeenValue(value);
    if (toHex(hsv) !== value) setHsv(toHsv(value));
  }
  const commit = (hex: string) => {
    setInner(hex);
    if (hex !== value) onValueChange?.(hex);
  };
  const fromHsv = (next: Hsv) => {
    setHsv(next);
    commit(toHex(next));
  };
  const fromHex = (hex: string) => {
    setHsv(toHsv(hex));
    commit(hex);
  };
  useLayoutEffect(() => {
    if (!pop || !box) return undefined;
    if (open) {
      if (opened.current) return undefined;
      opened.current = true;
      pop.style.setProperty('opacity', '0');
      requestAnimationFrame(() => {
        pop.style.removeProperty('opacity');
        if (!opened.current) return;
        if (!overlaps(pop.getBoundingClientRect(), box.getBoundingClientRect()))
          box.setAttribute('data-anchor', '');
        openMorph(pop, box);
      });
      return undefined;
    }
    if (!opened.current) return undefined;
    opened.current = false;
    closeMorph(pop, box).finished.then(
      () => box.removeAttribute('data-anchor'),
      () => undefined,
    );
    return undefined;
  }, [open, pop, box]);
  const dropper = typeof EyeDropper === 'undefined' ? undefined : EyeDropper;
  const pick = () => {
    if (dropper === undefined) return;
    void new dropper().open().then(
      (r) => {
        const hex = parseHex(r.sRGBHex);
        if (hex !== null) fromHex(hex);
      },
      () => undefined,
    );
  };
  return (
    <Popover.Root
      open={open}
      onOpenChange={(next) => {
        if (next && (readOnly || disabled)) return;
        setOpen(next);
      }}
    >
      <span
        ref={setBox}
        className={['v-input', 'v-colour', className].filter(Boolean).join(' ')}
        data-size={size}
        data-shape={shape}
        data-shadow={shadow || undefined}
        data-readonly={readOnly || undefined}
      >
        <Popover.Trigger
          className="v-colour-swatch"
          disabled={disabled}
          aria-label={`Choose a colour, now ${value}`}
          style={{ backgroundColor: value }}
          {...(readOnly ? { tabIndex: -1 } : {})}
        />
        <BaseInput
          className="v-input-control v-colour-text"
          value={draft ?? value}
          placeholder={placeholder}
          disabled={disabled}
          readOnly={readOnly}
          required={required}
          name={name}
          aria-label={ariaLabel}
          spellCheck={false}
          autoComplete="off"
          maxLength={7}
          pattern="#?([0-9a-fA-F]{3}|[0-9a-fA-F]{6})"
          onValueChange={(text: string) => {
            const clean = text.replace(/[^0-9a-fA-F#]/g, '');
            setDraft(clean);
            const hex = clean.replace('#', '').length === 6 ? parseHex(clean) : null;
            if (hex !== null) fromHex(hex);
          }}
          onBlur={() => {
            const hex = draft === null ? null : parseHex(draft);
            if (hex !== null) fromHex(hex);
            setDraft(null);
          }}
          onKeyDown={(e) => {
            if (e.key === 'Enter') e.currentTarget.blur();
          }}
        />
      </span>
      <Popover.Portal>
        <Popover.Positioner
          className={dropdownPositionerStyles()}
          sideOffset={6}
          align="start"
          anchor={box}
          collisionAvoidance={{ side: 'flip', align: 'shift', fallbackAxisSide: 'none' }}
        >
          <Popover.Popup
            ref={setPop}
            className={cn(dropdownPopupStyles(), 'v-colour-pop')}
            initialFocus={() => pop?.querySelector<HTMLElement>('[role=slider]') ?? null}
          >
            <ColourArea hsv={hsv} onChange={fromHsv} label="Shade" />
            <div className="v-colour-row">
              <Slider
                className="v-colour-hue"
                aria-label="Hue"
                max={359}
                value={Math.round(hsv.h)}
                onValueChange={(h) => fromHsv({ ...hsv, h })}
              />
              {dropper === undefined ? null : (
                <Button
                  size="sm"
                  variant="ghost"
                  icon={Pipette}
                  label="Pick a colour from the screen"
                  onClick={pick}
                />
              )}
            </div>
            {presets.length === 0 ? null : (
              <RadioGroup
                look="swatches"
                size="sm"
                label="Ready colours"
                hideLabel
                className="v-colour-presets"
                value={presetHexes.includes(value) ? value : null}
                onValueChange={fromHex}
              >
                {presetHexes.map((hex) => (
                  <Radio key={hex} value={hex} label={hex} />
                ))}
              </RadioGroup>
            )}
          </Popover.Popup>
        </Popover.Positioner>
      </Popover.Portal>
    </Popover.Root>
  );
};
ColourInput.displayName = 'ColourInput';

export { ColourInput };
